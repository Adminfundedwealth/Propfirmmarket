import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { PageMetadata } from '@/components/PageMetadata';
import { PublicSiteHeader } from '@/components/PublicSiteHeader';
import { MAX_SIZE_COMPARE } from '@/components/ChallengeSizeTable';
import { firms } from '@/data/firms';
import { getFirmPath } from '@/lib/firmService';
import {
  LOSS_TYPE_LABELS,
  RULE_FLAG_LABELS,
  STEP_LABELS,
  formatAccountSize,
  formatDays,
  formatMoney,
  formatSplit,
  formatTargets,
  formatVerified,
  toRows,
  type ChallengeRow,
} from '@/lib/challengeData';

const firmById = new Map(firms.map((f) => [f.id, f]));

export function parseCompareKeys(search: string): string[] {
  const raw = new URLSearchParams(search).get('rows') ?? '';
  return Array.from(new Set(raw.split(',').map((k) => k.trim()).filter(Boolean))).slice(0, MAX_SIZE_COMPARE);
}

const LINES: Array<[string, (r: ChallengeRow) => string]> = [
  ['Account', (r) => formatAccountSize(r.size.accountSize, r.program.accountCurrency)],
  ['Steps', (r) => STEP_LABELS[r.program.stepType]],
  ['Fee', (r) => formatMoney(r.size.price, r.program.priceCurrency)],
  ['Fee in ₹ (approx.)', (r) => formatMoney(r.priceInr, 'INR')],
  ['Fee % of account', (r) => `${r.feePctOfAccount}%`],
  ['Profit target', (r) => formatTargets(r.program)],
  ['Daily loss', (r) => (r.program.dailyLossPct === null ? 'None' : `${r.program.dailyLossPct}%`)],
  ['Max loss', (r) => (r.program.maxLossPct === null ? '—' : `${r.program.maxLossPct}%${r.program.maxLossType ? ` (${LOSS_TYPE_LABELS[r.program.maxLossType]})` : ''}`)],
  ['PT:DD ratio', (r) => (r.ptDdRatio === null ? '—' : String(r.ptDdRatio))],
  ['Trading days', (r) => formatDays(r.program.minTradingDays, r.program.maxTradingDays)],
  ['Profit split', (r) => formatSplit(r.program)],
  ['Payouts', (r) => r.program.payoutFrequency ?? 'Not confirmed'],
  ['Leverage', (r) => r.program.leverage ?? 'Not confirmed'],
  ['News trading', (r) => RULE_FLAG_LABELS[r.program.newsTrading]],
  ['Weekend holding', (r) => RULE_FLAG_LABELS[r.program.weekendHolding]],
  ['EAs / bots', (r) => RULE_FLAG_LABELS[r.program.eaAllowed]],
  ['Consistency rule', (r) => r.program.consistencyRule ?? 'None listed'],
  ['Fee refunded', (r) => (r.program.refundableFee === null ? 'Not confirmed' : r.program.refundableFee ? 'Yes' : 'No')],
  ['Platforms', (r) => r.program.platforms.join(', ')],
  ['Available in India', (r) => (r.program.availableInIndia === null ? 'Not confirmed' : r.program.availableInIndia ? 'Yes' : 'No')],
];

export function ChallengeSizeComparePage() {
  const keys = useMemo(() => parseCompareKeys(window.location.search), []);
  const rows = useMemo(() => {
    const all = new Map(toRows().map((r) => [r.key, r]));
    return keys.map((k) => all.get(k)).filter((r): r is ChallengeRow => Boolean(r));
  }, [keys]);
  const [copied, setCopied] = useState(false);

  function copyLink() {
    navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true)).catch(() => undefined);
  }

  return (
    <div className="pf-public-page">
      <PageMetadata
        title="Compare Prop Firm Challenges Side by Side | PropFirmMarket"
        description="Side-by-side comparison of prop firm challenge account sizes: fees, targets, loss limits, splits and rules."
        url="https://propfirmmarket.in/compare/challenges"
        noIndex
      />
      <PublicSiteHeader />
      <main className="pf-directory-main">
        <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/challenges">Challenges</Link><span aria-hidden="true">/</span><span aria-current="page">Compare</span>
        </nav>
        <section className="pf-directory-intro">
          <p className="pf-eyebrow">SIDE-BY-SIDE</p>
          <h1>Compare challenges</h1>
          <p>Up to {MAX_SIZE_COMPARE} account sizes, each checked against the firm's official website. Share this page's link to show someone the same comparison.</p>
        </section>

        {rows.length < 2 ? (
          <div className="pf-state pf-empty-state">
            <h2>Pick at least two account sizes</h2>
            <p>Tick 2 to {MAX_SIZE_COMPARE} rows in the challenges table, then choose “Compare selected”.</p>
            <Link className="btn btn-g" href="/challenges#sizes">Go to the challenges table</Link>
          </div>
        ) : (
          <>
            <div className="pf-results-row">
              <p>{rows.length} challenges compared</p>
              <button type="button" className="pf-reset-button" onClick={copyLink}>{copied ? 'Link copied' : 'Copy link'}</button>
              <Link className="pf-reset-button" href="/challenges#sizes">Change selection</Link>
            </div>
            <div className="pf-table-scroll" tabIndex={0} role="region" aria-label="Challenge comparison">
              <table className="pf-rate-table pf-compare-table">
                <thead>
                  <tr>
                    <th scope="col"><span className="sr-only">Detail</span></th>
                    {rows.map((r) => {
                      const firm = firmById.get(r.program.firmId);
                      return (
                        <th scope="col" key={r.key}>
                          {firm ? <Link href={getFirmPath(firm)}>{firm.name}</Link> : null}
                          <span className="pf-size-program">{r.program.program}</span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {LINES.map(([label, get]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      {rows.map((r) => <td key={r.key}>{get(r)}</td>)}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row">Checked</th>
                    {rows.map((r) => (
                      <td key={r.key}><a href={r.program.sourceUrl} target="_blank" rel="nofollow noopener noreferrer">{formatVerified(r.program.verifiedAt)}</a></td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
