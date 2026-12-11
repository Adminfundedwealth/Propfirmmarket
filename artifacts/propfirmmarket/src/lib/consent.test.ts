import { describe, expect, it, vi } from 'vitest';
import {
  ACCEPT_ALL,
  CONSENT_COOKIE_MAX_AGE,
  CONSENT_STORAGE_KEY,
  ESSENTIAL_ONLY,
  GTAG_CONSENT_DEFAULT,
  consentCookie,
  createConsentStore,
  parseConsent,
  readConsentCookie,
  toGtagConsent,
  type ConsentDeps,
} from './consent';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  };
}

function deps(overrides: Partial<ConsentDeps> = {}) {
  const cookies: string[] = [];
  const gtag = vi.fn();
  const base: ConsentDeps = {
    storage: memoryStorage(),
    readCookie: () => '',
    writeCookie: (c) => void cookies.push(c),
    gtag,
    now: () => new Date('2026-12-12T10:00:00Z'),
    secure: true,
    ...overrides,
  };
  return { deps: base, cookies, gtag: base.gtag as ReturnType<typeof vi.fn> };
}

describe('toGtagConsent', () => {
  it('maps analytics to analytics_storage and ads to the three ad signals', () => {
    expect(toGtagConsent({ analytics: true, ads: false })).toEqual({
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    expect(toGtagConsent({ analytics: false, ads: true })).toEqual({
      analytics_storage: 'denied',
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
    });
  });

  it('defaults everything to denied with wait_for_update', () => {
    expect(GTAG_CONSENT_DEFAULT).toEqual({
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      wait_for_update: 500,
    });
  });
});

describe('parseConsent', () => {
  it('accepts a valid current-version state', () => {
    const raw = JSON.stringify({ version: 1, timestamp: '2026-12-12T10:00:00.000Z', analytics: true, ads: false });
    expect(parseConsent(raw)).toEqual({ version: 1, timestamp: '2026-12-12T10:00:00.000Z', analytics: true, ads: false });
  });

  it.each([
    ['null', null],
    ['not json', '{oops'],
    ['old version', JSON.stringify({ version: 0, timestamp: 't', analytics: true, ads: true })],
    ['non-boolean flag', JSON.stringify({ version: 1, timestamp: 't', analytics: 'yes', ads: true })],
    ['missing timestamp', JSON.stringify({ version: 1, analytics: true, ads: true })],
  ])('treats %s as no choice', (_label, raw) => {
    expect(parseConsent(raw)).toBeNull();
  });
});

describe('consent cookie', () => {
  it('is first-party, one year, SameSite=Lax, and round-trips', () => {
    const state = { version: 1, timestamp: '2026-12-12T10:00:00.000Z', analytics: false, ads: true };
    const cookie = consentCookie(state, true);
    expect(cookie).toMatch(/^pfm_consent=/);
    expect(cookie).toContain(`Max-Age=${CONSENT_COOKIE_MAX_AGE}`);
    expect(CONSENT_COOKIE_MAX_AGE).toBe(31536000);
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Secure');
    expect(consentCookie(state, false)).not.toContain('Secure');
    const header = `other=1; ${cookie.split(';')[0]}; x=y`;
    expect(readConsentCookie(header)).toEqual(state);
    expect(readConsentCookie('other=1')).toBeNull();
  });
});

describe('createConsentStore', () => {
  it('has no choice by default (essential only) and sends nothing on restore', () => {
    const { deps: d, gtag } = deps();
    const store = createConsentStore(d);
    expect(store.get()).toBeNull();
    expect(store.restore()).toBeNull();
    expect(gtag).not.toHaveBeenCalled();
  });

  it('saves version, timestamp and booleans to storage and cookie, updates gtag and notifies', () => {
    const storage = memoryStorage();
    const { deps: d, cookies, gtag } = deps({ storage });
    const store = createConsentStore(d);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    const state = store.save(ACCEPT_ALL);

    expect(state).toEqual({ version: 1, timestamp: '2026-12-12T10:00:00.000Z', analytics: true, ads: true });
    expect(JSON.parse(storage.data.get(CONSENT_STORAGE_KEY)!)).toEqual(state);
    expect(cookies).toHaveLength(1);
    expect(gtag).toHaveBeenCalledWith('consent', 'update', toGtagConsent(ACCEPT_ALL));
    expect(listener).toHaveBeenCalledWith(state);
    expect(store.get()).toEqual(state);

    unsubscribe();
    store.save(ESSENTIAL_ONLY);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.get()).toMatchObject({ analytics: false, ads: false });
  });

  it('restores a saved choice to gtag on load', () => {
    const saved = { version: 1, timestamp: '2026-12-01T00:00:00.000Z', analytics: true, ads: false };
    const { deps: d, gtag } = deps({ storage: memoryStorage({ [CONSENT_STORAGE_KEY]: JSON.stringify(saved) }) });
    expect(createConsentStore(d).restore()).toEqual(saved);
    expect(gtag).toHaveBeenCalledWith('consent', 'update', toGtagConsent(saved));
  });

  it('falls back to the cookie when localStorage throws', () => {
    const saved = { version: 1, timestamp: '2026-12-01T00:00:00.000Z', analytics: false, ads: true };
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const { deps: d, gtag } = deps({
      storage: throwing,
      readCookie: () => consentCookie(saved, false).split(';')[0],
    });
    const store = createConsentStore(d);
    expect(store.get()).toEqual(saved);
    expect(() => store.save(ESSENTIAL_ONLY)).not.toThrow();
    expect(gtag).toHaveBeenCalledWith('consent', 'update', toGtagConsent(ESSENTIAL_ONLY));
  });

  it('still applies the choice when cookies cannot be written', () => {
    const { deps: d, gtag } = deps({
      writeCookie: () => {
        throw new Error('no cookies');
      },
    });
    expect(() => createConsentStore(d).save(ACCEPT_ALL)).not.toThrow();
    expect(gtag).toHaveBeenCalled();
  });
});
