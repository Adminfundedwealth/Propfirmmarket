import { Link } from 'wouter';
import { FeeTable } from '@/components/FeeTable';
import { PageMetadata } from '@/components/PageMetadata';
import { PublicSiteHeader } from '@/components/PublicSiteHeader';
import { useFaqJsonLd } from '@/components/useFaqJsonLd';
import { isOwnFirm } from '@/lib/firmContent';
import { getFirmPath } from '@/lib/firmService';
import {
  INDIA_COLUMNS,
  INDIA_DESCRIPTION,
  INDIA_H1,
  INDIA_MORE_LINKS,
  INDIA_PATH,
  INDIA_TITLE,
  buildIndiaPage,
} from '@/lib/indiaPage';

const content = buildIndiaPage();
const faq = content?.faq ?? [];

export function IndiaPropFirmsPage() {
  useFaqJsonLd(faq);

  return (
    <div className="pf-public-page">
      <PageMetadata title={INDIA_TITLE} description={INDIA_DESCRIPTION} url={`https://propfirmmarket.in${INDIA_PATH}`} />
      <PublicSiteHeader />
      <main className="pf-directory-main">
        <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/firms">Firms</Link><span aria-hidden="true">/</span><span aria-current="page">Best prop firms in India</span>
        </nav>
        <section className="pf-directory-intro">
          <p className="pf-eyebrow">FOR TRADERS IN INDIA</p>
          <h1>{INDIA_H1}</h1>
          {content?.intro.map((text) => <p key={text}>{text}</p>)}
          {content && <p className="pf-caution-note" role="note">{content.disclosure}</p>}
        </section>

        {content && (
          <>
            <section className="pf-size-section" aria-labelledby="pf-india-firms">
              <h2 id="pf-india-firms">{content.firmTable.heading}</h2>
              <p>{content.firmTable.intro}</p>
              <div className="pf-table-scroll" tabIndex={0} role="region" aria-label={content.firmTable.heading}>
                <table className="pf-rate-table pf-size-table">
                  <thead>
                    <tr>
                      <th scope="col">Firm</th>
                      {INDIA_COLUMNS.map((c) => <th scope="col" key={c.label}>{c.label}</th>)}
                      <th scope="col">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {content.firmTable.rows.map((row) => (
                      <tr key={row.firm.id}>
                        <th scope="row">
                          <Link href={getFirmPath(row.firm)}>{row.firm.name}</Link>
                          {isOwnFirm(row.firm) && <small> Our firm</small>}
                        </th>
                        {INDIA_COLUMNS.map((c) => <td key={c.label}>{c.get(row)}</td>)}
                        <td><a href={row.facts.sourceUrl} target="_blank" rel="nofollow noopener noreferrer">Payments</a></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="pf-table-note">{content.firmTable.note}</p>
            </section>

            <section className="pf-size-section" aria-labelledby="pf-india-picks">
              <h2 id="pf-india-picks">{content.picks.heading}</h2>
              <p>{content.picks.intro}</p>
              <ul className="pf-plain-list">{content.picks.items.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>

            <FeeTable section={content.budget} />

            <section className="pf-size-section" aria-labelledby="pf-india-law">
              <h2 id="pf-india-law">{content.law.heading}</h2>
              {content.law.paragraphs.map((text) => <p key={text}>{text}</p>)}
              <p>
                Sources:{' '}
                {content.law.sources.map((s, i) => (
                  <span key={s.href}>{i > 0 && ' · '}<a href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a></span>
                ))}
              </p>
            </section>

            {content.indian && (
              <section className="pf-size-section" aria-labelledby="pf-india-other">
                <h2 id="pf-india-other">{content.indian.heading}</h2>
                <p>{content.indian.intro}</p>
                <ul className="pf-plain-list">{content.indian.firms.map((f) => <li key={f.id}><Link href={getFirmPath(f)}>{f.name}</Link></li>)}</ul>
              </section>
            )}

            <section className="pf-size-section" aria-labelledby="pf-india-checklist">
              <h2 id="pf-india-checklist">{content.checklist.heading}</h2>
              <ul className="pf-plain-list">{content.checklist.items.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>

            <section className="pf-size-section" aria-labelledby="pf-india-faq">
              <h2 id="pf-india-faq">Prop firms in India FAQ</h2>
              <dl className="pf-faq">
                {content.faq.map((item) => <div key={item.q}><dt>{item.q}</dt><dd>{item.a}</dd></div>)}
              </dl>
            </section>
          </>
        )}
        {INDIA_MORE_LINKS.map((l) => <p key={l.href}><Link className="pf-back-link" href={l.href}>{l.label} →</Link></p>)}
      </main>
    </div>
  );
}
