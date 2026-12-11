import { useEffect, useState } from 'react';
import {
  ACCEPT_ALL,
  ESSENTIAL_ONLY,
  OPEN_CONSENT_EVENT,
  getConsent,
  saveConsent,
  type ConsentChoice,
} from '@/lib/consent';

/**
 * Fixed bottom consent banner. It overlays the page (no layout shift), shows until the
 * visitor chooses, and reopens in settings view from any "Cookie settings" link.
 */
export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [draft, setDraft] = useState<ConsentChoice>(ESSENTIAL_ONLY);

  useEffect(() => {
    if (!getConsent()) setOpen(true);
    const reopen = () => {
      const saved = getConsent();
      setDraft(saved ? { analytics: saved.analytics, ads: saved.ads } : ESSENTIAL_ONLY);
      setSettings(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  if (!open) return null;

  function choose(choice: ConsentChoice) {
    saveConsent(choice);
    setOpen(false);
    setSettings(false);
  }

  return (
    <div className="pf-consent" role="dialog" aria-modal="false" aria-labelledby="pf-consent-title">
      <p className="pf-consent-title" id="pf-consent-title">Cookies on PropFirmMarket</p>
      <p className="pf-consent-text">
        We use essential storage to run the site and, with your permission, analytics and advertising cookies.
        {' '}<a href="/privacy-policy#cookies">Privacy policy</a>
      </p>
      {settings && (
        <div className="pf-consent-options">
          <label className="pf-checkbox-field">
            <input type="checkbox" checked disabled />
            <span>Essential <small>(always on)</small></span>
          </label>
          <label className="pf-checkbox-field">
            <input
              type="checkbox"
              checked={draft.analytics}
              onChange={(event) => setDraft((d) => ({ ...d, analytics: event.target.checked }))}
            />
            <span>Analytics</span>
          </label>
          <label className="pf-checkbox-field">
            <input
              type="checkbox"
              checked={draft.ads}
              onChange={(event) => setDraft((d) => ({ ...d, ads: event.target.checked }))}
            />
            <span>Advertising</span>
          </label>
        </div>
      )}
      <div className="pf-consent-actions">
        <button type="button" className="btn btn-g" onClick={() => choose(ACCEPT_ALL)}>Accept all</button>
        <button type="button" className="btn btn-o" onClick={() => choose(ESSENTIAL_ONLY)}>Essential only</button>
        {settings ? (
          <button type="button" className="btn btn-o" onClick={() => choose(draft)}>Save settings</button>
        ) : (
          <button type="button" className="btn btn-o" onClick={() => setSettings(true)}>Settings</button>
        )}
      </div>
    </div>
  );
}

/** "Cookie settings" link: real href for no-JS/crawlers, opens the banner when JS runs. */
export function CookieSettingsLink({ className }: { className?: string }) {
  return (
    <a
      className={className}
      href="/privacy-policy#cookies"
      onClick={(event) => {
        event.preventDefault();
        window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
      }}
    >
      Cookie settings
    </a>
  );
}
