import { Link } from 'wouter';
import { GuideSections } from '@/components/GuideSections';
import { PageMetadata } from '@/components/PageMetadata';
import { PublicSiteHeader } from '@/components/PublicSiteHeader';
import { useFaqJsonLd } from '@/components/useFaqJsonLd';
import type { GuidePage as GuidePageContent } from '@/lib/guidePages';

export function GuidePage({ page }: { page: GuidePageContent }) {
  useFaqJsonLd(page.faq);

  return (
    <div className="pf-public-page">
      <PageMetadata title={page.title} description={page.description} url={`https://propfirmmarket.in${page.path}`} />
      <PublicSiteHeader />
      <main className="pf-directory-main">
        <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/firms">Firms</Link><span aria-hidden="true">/</span><span aria-current="page">{page.label}</span>
        </nav>
        <section className="pf-directory-intro">
          <p className="pf-eyebrow">{page.eyebrow}</p>
          <h1>{page.h1}</h1>
          {page.intro.map((text) => <p key={text}>{text}</p>)}
          {page.disclosure && <p className="pf-caution-note" role="note">{page.disclosure}</p>}
        </section>

        <GuideSections sections={page.sections} />

        <section className="pf-size-section" aria-labelledby="pf-guide-faq">
          <h2 id="pf-guide-faq">{page.faqHeading}</h2>
          <dl className="pf-faq">
            {page.faq.map((item) => <div key={item.q}><dt>{item.q}</dt><dd>{item.a}</dd></div>)}
          </dl>
        </section>
        {page.links.map((l) => <p key={l.href}><Link className="pf-back-link" href={l.href}>{l.label} →</Link></p>)}
      </main>
    </div>
  );
}
