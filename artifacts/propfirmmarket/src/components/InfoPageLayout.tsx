import { useEffect, type ReactNode } from 'react';
import { Link } from 'wouter';
import { PageMetadata } from './PageMetadata';
import { PublicSiteHeader } from './PublicSiteHeader';
import { INFO_PAGES, INFO_PAGE_LINKS, parseInline, type InfoPage, type InfoSection } from '@/lib/sitePages';

/** Renders a content string, turning `[label](href)` into links. */
export function InlineText({ value }: { value: string }) {
  return (
    <>
      {parseInline(value).map((part, i) => {
        if (!('href' in part)) return <span key={i}>{part.text}</span>;
        if (part.href.startsWith('/') && !part.href.includes('#')) return <Link key={i} href={part.href}>{part.text}</Link>;
        if (/^https?:\/\//.test(part.href)) {
          return <a key={i} href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>;
        }
        return <a key={i} href={part.href}>{part.text}</a>;
      })}
    </>
  );
}

/** `extras` adds content at the end of the section with that id. */
export function InfoSections({ sections, extras }: { sections: InfoSection[]; extras?: Record<string, ReactNode> }) {
  return (
    <>
      {sections.map((section) => (
        <section className="pf-detail-panel pf-info-section" id={section.id} key={section.id} aria-labelledby={`pf-info-${section.id}`}>
          <h2 id={`pf-info-${section.id}`}>{section.heading}</h2>
          {section.blocks.map((block, i) =>
            'p' in block ? (
              <p className="pf-detail-copy" key={i}><InlineText value={block.p} /></p>
            ) : (
              <ul className="pf-detail-copy" style={{ paddingLeft: '1.25rem' }} key={i}>
                {block.ul.map((item) => <li key={item}><InlineText value={item} /></li>)}
              </ul>
            ),
          )}
          {extras?.[section.id]}
        </section>
      ))}
    </>
  );
}

/** Shared layout for about / contact / advertise / legal pages, matching the reviews policy page. */
export function InfoPageLayout({ page, children }: { page: InfoPage; children?: ReactNode }) {
  useEffect(() => {
    // Client-side navigation doesn't scroll to #fragments (e.g. /privacy-policy#cookies).
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [page.key]);

  return (
    <div className="pf-public-page">
      <PageMetadata title={page.title} description={page.description} url={`https://propfirmmarket.in${page.path}`} />
      <PublicSiteHeader />
      <main className="pf-directory-main">
        <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{page.label}</span>
        </nav>
        <section className="pf-directory-intro" aria-labelledby="pf-info-title">
          <p className="pf-eyebrow">{page.eyebrow}</p>
          <h1 id="pf-info-title">{page.h1}</h1>
          <p>{page.intro}</p>
          {page.effectiveDate && <div className="pf-directory-count">Effective date: {page.effectiveDate}</div>}
        </section>
        {children ?? <InfoSections sections={page.sections} />}
        <nav className="pf-info-links" aria-label="Site information">
          {INFO_PAGE_LINKS.map((key) => (
            <a key={key} href={INFO_PAGES[key].path} aria-current={key === page.key ? 'page' : undefined}>{INFO_PAGES[key].label}</a>
          ))}
        </nav>
      </main>
    </div>
  );
}

/** Generic page for content-only info pages (about, privacy, terms, disclaimer). */
export function InfoContentPage({ page, sectionExtras }: { page: InfoPage; sectionExtras?: Record<string, ReactNode> }) {
  return <InfoPageLayout page={page}><InfoSections sections={page.sections} extras={sectionExtras} /></InfoPageLayout>;
}
