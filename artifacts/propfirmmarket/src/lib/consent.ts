/**
 * Cookie consent: stores the visitor's choice, mirrors it to Google Consent Mode v2 and lets
 * other code (analytics, future ad slots) check or follow it.
 *
 * Default is essential only: nothing beyond essential storage until the visitor chooses.
 * The choice lives in localStorage and in a first-party `pfm_consent` cookie (1 year,
 * SameSite=Lax) so the server can read it too.
 */

export const CONSENT_VERSION = 1;
export const CONSENT_STORAGE_KEY = 'pfm_consent_v1';
export const CONSENT_COOKIE = 'pfm_consent';
export const CONSENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
/** Window event that asks the banner to open its settings. */
export const OPEN_CONSENT_EVENT = 'pfm:open-consent';

export interface ConsentChoice {
  analytics: boolean;
  ads: boolean;
}

export interface ConsentState extends ConsentChoice {
  version: number;
  /** ISO time the choice was made. */
  timestamp: string;
}

export type GtagConsent = {
  analytics_storage: 'granted' | 'denied';
  ad_storage: 'granted' | 'denied';
  ad_user_data: 'granted' | 'denied';
  ad_personalization: 'granted' | 'denied';
};

export const ESSENTIAL_ONLY: ConsentChoice = { analytics: false, ads: false };
export const ACCEPT_ALL: ConsentChoice = { analytics: true, ads: true };

/** Consent Mode v2 default, sent before any gtag config. */
export const GTAG_CONSENT_DEFAULT = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
  wait_for_update: 500,
} as const;

const grant = (on: boolean) => (on ? 'granted' : 'denied');

/** analytics → analytics_storage; ads → ad_storage, ad_user_data, ad_personalization. */
export function toGtagConsent(choice: ConsentChoice): GtagConsent {
  return {
    analytics_storage: grant(choice.analytics),
    ad_storage: grant(choice.ads),
    ad_user_data: grant(choice.ads),
    ad_personalization: grant(choice.ads),
  };
}

/** Validates a stored value; anything malformed or from another version counts as no choice. */
export function parseConsent(raw: string | null | undefined): ConsentState | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<ConsentState>;
    if (
      v &&
      v.version === CONSENT_VERSION &&
      typeof v.analytics === 'boolean' &&
      typeof v.ads === 'boolean' &&
      typeof v.timestamp === 'string'
    ) {
      return { version: v.version, timestamp: v.timestamp, analytics: v.analytics, ads: v.ads };
    }
  } catch {
    // fall through
  }
  return null;
}

export function consentCookie(state: ConsentState, secure: boolean): string {
  return `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(state))}; Max-Age=${CONSENT_COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secure ? '; Secure' : ''}`;
}

/** Reads `pfm_consent` from a document.cookie string. */
export function readConsentCookie(cookieHeader: string): ConsentState | null {
  for (const part of cookieHeader.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === CONSENT_COOKIE) {
      try {
        return parseConsent(decodeURIComponent(rest.join('=')));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export interface ConsentDeps {
  storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  readCookie: () => string;
  writeCookie: (cookie: string) => void;
  gtag: (...args: unknown[]) => void;
  now: () => Date;
  secure: boolean;
}

export interface ConsentStore {
  /** The saved choice, or null when the visitor has not chosen (treat as essential only). */
  get(): ConsentState | null;
  save(choice: ConsentChoice): ConsentState;
  /** Re-sends a saved choice to gtag (page load). Returns it, or null. */
  restore(): ConsentState | null;
  subscribe(listener: (state: ConsentState) => void): () => void;
}

export function createConsentStore(deps: ConsentDeps): ConsentStore {
  const listeners = new Set<(state: ConsentState) => void>();

  function get(): ConsentState | null {
    let stored: ConsentState | null = null;
    try {
      stored = parseConsent(deps.storage?.getItem(CONSENT_STORAGE_KEY));
    } catch {
      stored = null;
    }
    if (stored) return stored;
    try {
      return readConsentCookie(deps.readCookie());
    } catch {
      return null;
    }
  }

  return {
    get,
    save(choice) {
      const state: ConsentState = {
        version: CONSENT_VERSION,
        timestamp: deps.now().toISOString(),
        analytics: choice.analytics,
        ads: choice.ads,
      };
      try {
        deps.storage?.setItem(CONSENT_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // storage blocked: the cookie still carries the choice
      }
      try {
        deps.writeCookie(consentCookie(state, deps.secure));
      } catch {
        // cookies blocked: the choice still applies for this page view
      }
      deps.gtag('consent', 'update', toGtagConsent(state));
      for (const listener of listeners) listener(state);
      return state;
    },
    restore() {
      const state = get();
      if (state) deps.gtag('consent', 'update', toGtagConsent(state));
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

// ---------- browser instance ----------

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; __pfmConsentDefault?: boolean };

/** Makes sure window.gtag exists (queues into dataLayer until gtag.js loads). */
export function ensureGtag(): (...args: unknown[]) => void {
  if (typeof window === 'undefined') return () => {};
  const w = window as GtagWindow;
  w.dataLayer = Array.isArray(w.dataLayer) ? w.dataLayer : [];
  if (typeof w.gtag !== 'function') {
    const dataLayer = w.dataLayer;
    // gtag.js only understands the Arguments object, not a copied array.
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      dataLayer.push(arguments);
    };
  }
  return w.gtag;
}

/** Sends the Consent Mode default once (index.html normally does this before anything else). */
export function ensureConsentDefault(): void {
  if (typeof window === 'undefined') return;
  const w = window as GtagWindow;
  if (w.__pfmConsentDefault) return;
  ensureGtag()('consent', 'default', { ...GTAG_CONSENT_DEFAULT });
  w.__pfmConsentDefault = true;
}

function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

let browserStore: ConsentStore | null = null;

function store(): ConsentStore {
  if (!browserStore) {
    browserStore = createConsentStore({
      storage: browserStorage(),
      readCookie: () => (typeof document === 'undefined' ? '' : document.cookie),
      writeCookie: (cookie) => {
        if (typeof document !== 'undefined') document.cookie = cookie;
      },
      gtag: (...args) => ensureGtag()(...args),
      now: () => new Date(),
      secure: typeof location !== 'undefined' && location.protocol === 'https:',
    });
  }
  return browserStore;
}

/** The saved choice, or null if none yet (essential only). */
export function getConsent(): ConsentState | null {
  return store().get();
}

/** True only when the visitor has granted that category. */
export function hasConsent(category: keyof ConsentChoice): boolean {
  return getConsent()?.[category] === true;
}

export function saveConsent(choice: ConsentChoice): ConsentState {
  return store().save(choice);
}

export function restoreConsent(): ConsentState | null {
  return store().restore();
}

export function onConsentChange(listener: (state: ConsentState) => void): () => void {
  return store().subscribe(listener);
}

/** Opens the consent banner's settings (used by "Cookie settings" links). */
export function openConsentSettings(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
