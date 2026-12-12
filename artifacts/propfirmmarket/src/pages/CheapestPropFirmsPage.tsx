import { Link } from 'wouter';
import { FeeTable } from '@/components/FeeTable';
import { PageMetadata } from '@/components/PageMetadata';
import { PublicSiteHeader } from '@/components/PublicSiteHeader';
import { useFaqJsonLd } from '@/components/useFaqJsonLd';
import {
  CHEAPEST_DESCRIPTION,
  CHEAPEST_H1,
  CHEAPEST_PATH,
  CHEAPEST_TITLE,
  buildCheapestPage,
} from '@/lib/cheapestPage';

const content = buildCheapestPage();
const faq = content?.faq ?? [];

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
        <p><Link className="pf-back-link" href="/best-prop-firms-india">Best prop firms in India →</Link></p>
      </main>
    </div>
  );
}
