import { Link } from 'wouter';
import type { GuideCell, GuideSection } from '@/lib/guidePages';

function Anchor({ href, children }: { href: string; children: React.ReactNode }) {
  return href.startsWith('/')
    ? <Link href={href}>{children}</Link>
    : <a href={href} target="_blank" rel="nofollow noopener noreferrer">{children}</a>;
}

function Cell({ cell }: { cell: GuideCell }) {
  return (
    <>
      {cell.href ? <Anchor href={cell.href}>{cell.text}</Anchor> : cell.text}
      {cell.small && <small> {cell.small}</small>}
    </>
  );
}

/** Renders guide sections. Firm pages pass their own panel classes to keep their look. */
export function GuideSections({ sections, className = 'pf-size-section', textClassName }: {
  sections: GuideSection[];
  className?: string;
  textClassName?: string;
}) {
  return (
    <>
      {sections.map((s) => (
        <section className={className} id={s.id} aria-labelledby={`${s.id}-heading`} key={s.id}>
          <h2 id={`${s.id}-heading`}>{s.heading}</h2>
          {s.paragraphs?.map((text) => <p className={textClassName} key={text}>{text}</p>)}
          {s.table && (
            <>
              <div className="pf-table-scroll" tabIndex={0} role="region" aria-label={s.heading}>
                <table className={`pf-rate-table pf-size-table pf-guide-table${s.table.columns.length <= 4 ? ' pf-guide-table-narrow' : ''}`}>
                  <thead>
                    <tr>{s.table.columns.map((c, i) => (c ? <th scope="col" key={c}>{c}</th> : <td key={i} />))}</tr>
                  </thead>
                  <tbody>
                    {s.table.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, i) => (i === 0 ? <th scope="row" key={i}><Cell cell={cell} /></th> : <td key={i}><Cell cell={cell} /></td>))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {s.table.note && <p className="pf-table-note">{s.table.note}</p>}
            </>
          )}
          {s.items && <ul className="pf-plain-list">{s.items.map((item) => <li key={item}>{item}</li>)}</ul>}
          {s.sources && (
            <p className="pf-guide-links">
              {s.sources.map((l, i) => <span key={l.href}>{i > 0 && ' · '}<Anchor href={l.href}>{l.label}</Anchor></span>)}
            </p>
          )}
        </section>
      ))}
    </>
  );
}
