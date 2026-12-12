import { Link } from 'wouter';
import { PageMetadata } from '@/components/PageMetadata';
import { PublicSiteHeader } from '@/components/PublicSiteHeader';
import { useFaqJsonLd } from '@/components/useFaqJsonLd';
import {
  CHEAPEST_COLUMNS,
  CHEAPEST_DESCRIPTION,
  CHEAPEST_H1,
  CHEAPEST_PATH,
  CHEAPEST_TITLE,
  buildCheapestPage,
  rowFirm,
  type CheapestSection,
} from '@/lib/cheapestPage';
import { formatVerified } from '@/lib/challengeData';
import { isOwnFirm } from '@/lib/firmContent';
import { getFirmPath } from '@/lib/firmService';

const content = buildCheapestPage();
const faq = content?.faq ?? [];

function FeeTable({ section }: { section: CheapestSection }) {
  return (
    <section className="pf-size-section" id={section.id} aria-labelledby={`${section.id}-heading`}>
      <h2 id={`${section.id}-heading`}>{section.heading}</h2>
      <p>{section.intro}</p>
      <div className="pf-table-scroll" tabIndex={0} role="region" aria-label={section.heading}>
        <table className="pf-rate-table pf-size-table">
          <thead>
            <tr>
              <th scope="col">Firm / program</th>
              {CHEAPEST_COLUMNS.map((c) => <th scope="col" key={c.label}>{c.label}</th>)}
              <th scope="col">Checked</th>
            </tr>
          </thead>
          <tbody>
            {section.rows.map((row) => {
              const firm = rowFirm(row);
              return (
                <tr key={row.key}>
                  <th scope="row">
                    {firm && <Link href={getFirmPath(firm)}>{firm.name}</Link>}
                    {firm && isOwnFirm(firm) && <small> Our firm</small>}
                    <span className="pf-size-program">{row.program.program}</span>
                  </th>
                  {CHEAPEST_COLUMNS.map((c) => <td key={c.label}>{c.get(row)}</td>)}
                  <td><a href={row.program.sourceUrl} target="_blank" rel="nofollow noopener noreferrer">{formatVerified(row.program.verifiedAt)}</a></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function CheapestPropFirmsPage() {
  useFaqJsonLd(faq);

  return (
    <div className="pf-public-page">
      <PageMetadata title={CHEAPEST_TITLE} description={CHEAPEST_DESCRIPTION} url={`https://propfirmmarket.in${CHEAPEST_PATH}`} />
      <PublicSiteHeader />
      <main className="pf-directory-main">
        <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/challenges">Challenges</Link><span aria-hidden="true">/</span><span aria-current="page">Cheapest prop firms</span>
        </nav>
        <section className="pf-directory-intro">
          <p className="pf-eyebrow">FEES CHECKED AGAINST OFFICIAL SITES</p>
          <h1>{CHEAPEST_H1}</h1>
          {content?.intro.map((text) => <p key={text}>{text}</p>)}
          {content && <p className="pf-caution-note" role="note">{content.disclosure}</p>}
        </section>

        {content && (
          <>
            {content.sections.map((section) => <FeeTable section={section} key={section.id} />)}
            <p className="pf-table-note">{content.tableNote}</p>

            <section className="pf-size-section" aria-labelledby="pf-hidden-heading">
              <h2 id="pf-hidden-heading">{content.hidden.heading}</h2>
              <ul className="pf-plain-list">{content.hidden.items.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>

            <section className="pf-size-section" aria-labelledby="pf-cheapest-faq">
              <h2 id="pf-cheapest-faq">Cheapest prop firm FAQ</h2>
              <dl className="pf-faq">
                {content.faq.map((item) => <div key={item.q}><dt>{item.q}</dt><dd>{item.a}</dd></div>)}
              </dl>
            </section>
          </>
        )}
        <p><Link className="pf-back-link" href="/challenges#sizes">Filter and compare every account size →</Link></p>
      </main>
    </div>
  );
}
