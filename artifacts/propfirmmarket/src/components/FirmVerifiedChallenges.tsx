import { useMemo, type ReactNode } from 'react';
import { Link } from 'wouter';
import { ChallengeSizeTable } from '@/components/ChallengeSizeTable';
import { useFaqJsonLd } from '@/components/useFaqJsonLd';
import {
  STEP_LABELS,
  buildFirmFaq,
  formatVerified,
  getProgramsByFirmId,
  programRuleFacts,
} from '@/lib/challengeData';
import { getIntlComparisonLinks } from '@/lib/guidePages';
import { GuideSections } from '@/components/GuideSections';
import { buildFuturesFaq, buildFuturesSections, getFuturesProgramsByFirmId } from '@/lib/futuresData';

/** Account sizes, per-program rules and an FAQ for firms with verified challenge data. */
export function FirmVerifiedChallenges({ firmId, firmName, visitAction }: { firmId: number; firmName: string; visitAction?: ReactNode }) {
  const programs = useMemo(() => getProgramsByFirmId(firmId), [firmId]);
  const futures = useMemo(() => getFuturesProgramsByFirmId(firmId), [firmId]);
  const faq = useMemo(
    () => (programs.length ? buildFirmFaq(firmName, programs) : buildFuturesFaq(firmName, futures)),
    [firmName, programs, futures],
  );

  useFaqJsonLd(faq);

  if (!programs.length && futures.length) {
    return (
      <>
        <section className="pf-detail-panel" aria-labelledby="pf-futures-title">
          <h2 id="pf-futures-title">{firmName} futures accounts and fees</h2>
          <p className="pf-detail-copy">Every account size {firmName} currently sells, read from its official website.</p>
          <GuideSections sections={buildFuturesSections(firmName, futures)} className="pf-program-block" />
          {visitAction}
        </section>
        <section className="pf-detail-panel" aria-labelledby="pf-faq-title">
          <h2 id="pf-faq-title">{firmName} FAQ</h2>
          <dl className="pf-faq">
            {faq.map((item) => <div key={item.q}><dt>{item.q}</dt><dd>{item.a}</dd></div>)}
          </dl>
        </section>
      </>
    );
  }

  if (!programs.length) return null;

  return (
    <>
      <section className="pf-detail-panel" aria-labelledby="pf-sizes-title">
        <h2 id="pf-sizes-title">{firmName} challenges and account sizes</h2>
        <p className="pf-detail-copy">
          Every account size {firmName} currently sells, read from its official website. Sort by any column.
        </p>
        <ChallengeSizeTable programs={programs} compact />
        {visitAction}
        <Link className="pf-back-link" href="/challenges#sizes">Compare with other firms' account sizes →</Link>
        {getIntlComparisonLinks(firmId).map((l) => (
          <p key={l.href}><Link className="pf-back-link" href={l.href}>{l.label}: fees and rules side by side →</Link></p>
        ))}
      </section>

      <section className="pf-detail-panel" aria-labelledby="pf-program-rules-title">
        <h2 id="pf-program-rules-title">{firmName} rules by program</h2>
        {programs.map((p) => (
          <div className="pf-program-block" key={p.id}>
            <h3>{p.program} ({STEP_LABELS[p.stepType]})</h3>
            <p className="pf-program-meta">
              Checked {formatVerified(p.verifiedAt)} against{' '}
              <a href={p.sourceUrl} target="_blank" rel="nofollow noopener noreferrer">{firmName}'s official page</a>
            </p>
            <dl className="pf-detail-facts">
              {programRuleFacts(p).map(([label, value]) => (
                <div className="pf-detail-fact" key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
            {p.notes?.map((n) => <p className="pf-detail-copy" key={n}>{n}</p>)}
          </div>
        ))}
      </section>

      {faq.length > 0 && (
        <section className="pf-detail-panel" aria-labelledby="pf-faq-title">
          <h2 id="pf-faq-title">{firmName} FAQ</h2>
          <dl className="pf-faq">
            {faq.map((item) => (
              <div key={item.q}><dt>{item.q}</dt><dd>{item.a}</dd></div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}
