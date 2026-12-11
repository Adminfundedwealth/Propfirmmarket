import { useState, type FormEvent } from 'react';
import { InfoPageLayout, InfoSections } from '@/components/InfoPageLayout';
import { submitEnquiry } from '@/lib/enquiries';
import { analytics } from '@/lib/analytics';
import { INFO_PAGES, SUPPORT_EMAIL } from '@/lib/sitePages';

type SendState = 'idle' | 'sending' | 'sent' | 'failed';

export function ContactPage() {
  const page = INFO_PAGES.contact;
  const [state, setState] = useState<SendState>('idle');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? '');
    setState('sending');
    const ok = await submitEnquiry({
      kind: 'contact',
      name: field('name'),
      email: field('email'),
      subject: field('subject'),
      message: field('message'),
      hp: field('company_website'),
    });
    if (ok) analytics.track('contact_form_submit', { page: '/contact' });
    setState(ok ? 'sent' : 'failed');
  }

  return (
    <InfoPageLayout page={page}>
      <section className="pf-detail-panel" aria-labelledby="pf-contact-form-title">
        <h2 id="pf-contact-form-title">Send a message</h2>
        {state === 'sent' ? (
          <p className="pf-form-status pf-form-success" role="status">Thank you — your message has been sent. We’ll reply by email.</p>
        ) : (
          <form className="pf-enquiry-form" onSubmit={onSubmit}>
            <div className="pf-form-grid">
              <label className="pf-field" htmlFor="contact-name">
                <span>Name</span>
                <input id="contact-name" name="name" required maxLength={120} autoComplete="name" />
              </label>
              <label className="pf-field" htmlFor="contact-email">
                <span>Email</span>
                <input id="contact-email" name="email" type="email" required maxLength={254} autoComplete="email" />
              </label>
            </div>
            <label className="pf-field" htmlFor="contact-subject">
              <span>Subject</span>
              <input id="contact-subject" name="subject" maxLength={200} />
            </label>
            <label className="pf-field" htmlFor="contact-message">
              <span>Message</span>
              <textarea id="contact-message" name="message" required maxLength={5000} rows={6} />
            </label>
            <div className="pf-hp" aria-hidden="true">
              <label>Leave this field empty <input name="company_website" tabIndex={-1} autoComplete="off" /></label>
            </div>
            {state === 'failed' && (
              <p className="pf-form-status pf-unavailable" role="alert">
                Couldn't send right now — please email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
              </p>
            )}
            <div className="pf-detail-actions">
              <button className="btn btn-g" type="submit" disabled={state === 'sending'}>
                {state === 'sending' ? 'Sending…' : 'Send message'}
              </button>
            </div>
          </form>
        )}
      </section>
      <InfoSections sections={page.sections} />
    </InfoPageLayout>
  );
}
