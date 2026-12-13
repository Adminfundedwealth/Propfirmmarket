import { useEffect, useMemo } from 'react';
import { Link } from 'wouter';
import { AdSlot } from '@/components/AdSlot';
import { GuideSections } from '@/components/GuideSections';
import { PageMetadata } from '@/components/PageMetadata';
import { PublicSiteHeader } from '@/components/PublicSiteHeader';
import { useFaqJsonLd, useJsonLd } from '@/components/useFaqJsonLd';
import { analytics } from '@/lib/analytics';
import { GUIDE_AUTHOR, guideArticleJsonLd, type BlogGuide } from '@/lib/blogGuides';
import { formatVerified } from '@/lib/challengeData';

export function BlogGuidePage({ guide }: { guide: BlogGuide }) {
  useFaqJsonLd(guide.faq);
  useJsonLd('Article', useMemo(() => guideArticleJsonLd(guide), [guide]));

  useEffect(() => {
    analytics.track('blog_view', {
      blog_slug: guide.slug,
      blog_category: guide.category,
      source_page: analytics.getPreviousPagePath() || '/',
    });
  }, [guide]);

  return (
    <div className="pf-public-page">
      <PageMetadata title={`${guide.seoTitle} | PropFirmMarket`} description={guide.description} url={`https://propfirmmarket.in${guide.path}`} />
      <PublicSiteHeader />
      <main className="pf-directory-main">
        <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/blog">Guides</Link><span aria-hidden="true">/</span><span aria-current="page">{guide.tags[0]}</span>
        </nav>
        <article>
          <section className="pf-directory-intro">
            <p className="pf-eyebrow">{guide.category.toUpperCase()}</p>
            <h1>{guide.title}</h1>
            <p className="pf-guide-links">
              By <Link href="/about">{GUIDE_AUTHOR}</Link> · Last checked <time dateTime={guide.checked}>{formatVerified(guide.checked)}</time> · {guide.readTime} min read
            </p>
            {guide.intro.map((text) => <p key={text}>{text}</p>)}
            {guide.disclosure && <p className="pf-caution-note" role="note">{guide.disclosure}</p>}
          </section>

          <GuideSections sections={guide.sections.slice(0, 2)} />
          <AdSlot slot="in_content_1" />
          <GuideSections sections={guide.sections.slice(2, 5)} />
          <AdSlot slot="in_content_2" />
          <GuideSections sections={guide.sections.slice(5)} />

          <section className="pf-size-section" aria-labelledby="pf-guide-faq">
            <h2 id="pf-guide-faq">Common questions</h2>
            <dl className="pf-faq">
              {guide.faq.map((item) => <div key={item.q}><dt>{item.q}</dt><dd>{item.a}</dd></div>)}
            </dl>
          </section>
        </article>
        {guide.links.map((l) => <p key={l.href}><Link className="pf-back-link" href={l.href}>{l.label} →</Link></p>)}
        <p><Link className="pf-back-link" href="/blog">All guides →</Link></p>
      </main>
    </div>
  );
}
