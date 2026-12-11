import { useState, type FormEvent } from 'react';
import { InfoPageLayout, InfoSections } from '@/components/InfoPageLayout';
import { submitEnquiry } from '@/lib/enquiries';
import { analytics } from '@/lib/analytics';
import { AD_PRODUCTS, INFO_PAGES, PARTNER_EMAIL, RATE_PLACEHOLDER } from '@/lib/sitePages';

type SendState = 'idle' | 'sending' | 'sent' | 'failed';

export function AdvertisePage() {
  const page = INFO_PAGES.advertise;
  const [state, setState] = useState<SendState>('idle');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? '');
    setState('sending');
    const ok = await submitEnquiry({
      kind: 'advertise',
      company: field('company'),
      name: field('name'),
      email: field('email'),
      phone: field('phone'),
      website: field('website'),
      products: data.getAll('products').map(String),
      budget: field('budget'),
      message: field('message'),
      hp: field('company_url'),
    });
    if (ok) {
      analytics.track('advertise_form_submit', {
        page: '/advertise',
        product_count: data.getAll('products').length,
      });
    }
    setState(ok ? 'sent' : 'failed');
  }

  return (
    <InfoPageLayout page={page}>
      <InfoSections sections={page.sections.slice(0, 1)} />
      <section className="pf-detail-panel" aria-labelledby="pf-ad-products-title">
        <h2 id="pf-ad-products-title">Ad products and rate card</h2>
        <div className="pf-table-wrap">
          <table className="pf-rate-table">
            <thead>
              <tr><th scope="col">Placement</th><th scope="col">Details</th><th scope="col">Rate</th></tr>
            </thead>
            <tbody>
              {AD_PRODUCTS.map((product) => (
                <tr key={product.id}>
                  <th scope="row">{product.name}</th>
                  <td>{product.description}</td>
                  <td>{RATE_PLACEHOLDER}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="pf-detail-copy">Media kit on request. Email <a href={`mailto:${PARTNER_EMAIL}`}>{PARTNER_EMAIL}</a>.</p>
      </section>
      <InfoSections sections={page.sections.slice(1)} />
      <section className="pf-detail-panel" aria-labelledby="pf-ad-form-title">
        <h2 id="pf-ad-form-title">Advertising enquiry</h2>
        {state === 'sent' ? (
          <p className="pf-form-status pf-form-success" role="status">Thank you — your enquiry has been sent. We’ll reply by email with the media kit and availability.</p>
        ) : (
          <form className="pf-enquiry-form" onSubmit={onSubmit}>
            <div className="pf-form-grid">
              <label className="pf-field" htmlFor="ad-company">
                <span>Company</span>
                <input id="ad-company" name="company" required maxLength={200} autoComplete="organization" />
              </label>
              <label className="pf-field" htmlFor="ad-name">
                <span>Contact name</span>
                <input id="ad-name" name="name" required maxLength={120} autoComplete="name" />
              </label>
              <label className="pf-field" htmlFor="ad-email">
                <span>Email</span>
                <input id="ad-email" name="email" type="email" required maxLength={254} autoComplete="email" />
              </label>
              <label className="pf-field" htmlFor="ad-phone">
                <span>Phone (optional)</span>
                <input id="ad-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" />
              </label>
              <label className="pf-field" htmlFor="ad-website">
                <span>Website</span>
                <input id="ad-website" name="website" maxLength={300} placeholder="https://" autoComplete="url" />
              </label>
              <label className="pf-field" htmlFor="ad-budget">
                <span>Monthly budget (optional)</span>
                <input id="ad-budget" name="budget" maxLength={100} />
              </label>
            </div>
            <fieldset className="pf-checkbox-group">
              <legend>Products of interest</legend>
              {AD_PRODUCTS.map((product) => (
                <label className="pf-checkbox-field" key={product.id}>
                  <input type="checkbox" name="products" value={product.name} />
                  <span>{product.name}</span>
                </label>
              ))}
            </fieldset>
            <label className="pf-field" htmlFor="ad-message">
              <span>Message</span>
              <textarea id="ad-message" name="message" required maxLength={5000} rows={5} />
            </label>
            <div className="pf-hp" aria-hidden="true">
              <label>Leave this field empty <input name="company_url" tabIndex={-1} autoComplete="off" /></label>
            </div>
            {state === 'failed' && (
              <p className="pf-form-status pf-unavailable" role="alert">
                Couldn't send right now — please email <a href={`mailto:${PARTNER_EMAIL}`}>{PARTNER_EMAIL}</a>
              </p>
            )}
            <div className="pf-detail-actions">
              <button className="btn btn-g" type="submit" disabled={state === 'sending'}>
                {state === 'sending' ? 'Sending…' : 'Send enquiry'}
              </button>
            </div>
          </form>
        )}
      </section>
    </InfoPageLayout>
  );
}
