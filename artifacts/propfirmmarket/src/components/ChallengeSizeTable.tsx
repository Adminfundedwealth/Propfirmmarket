import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { firms } from '@/data/firms';
import { getFirmPath } from '@/lib/firmService';
import {
  FX_DATE,
  LOSS_TYPE_LABELS,
  STEP_LABELS,
  formatAccountSize,
  formatMoney,
  formatTargets,
  formatVerified,
  toRows,
  type ChallengeProgram,
  type ChallengeRow,
} from '@/lib/challengeData';

type SortKey = 'firm' | 'size' | 'price' | 'cost' | 'target' | 'daily' | 'max' | 'ratio' | 'split';
type SizeBucket = '' | 'small' | 'mid' | 'large' | 'xl';

export const MAX_SIZE_COMPARE = 4;

const firmById = new Map(firms.map((f) => [f.id, f]));

function sizeBucket(usd: number): SizeBucket {
  if (usd <= 15000) return 'small';
  if (usd <= 60000) return 'mid';
  if (usd <= 120000) return 'large';
  return 'xl';
}

function sortValue(row: ChallengeRow, key: SortKey): number | string {
  const p = row.program;
  switch (key) {
    case 'firm': return `${firmById.get(p.firmId)?.name ?? ''} ${p.program}`;
    case 'size': return row.accountSizeUsd;
    case 'price': return row.priceInr;
    case 'cost': return row.feePctOfAccount;
    case 'target': return p.profitTargets[0] ?? 0;
    case 'daily': return p.dailyLossPct ?? Number.POSITIVE_INFINITY;
    case 'max': return p.maxLossPct ?? -1;
    case 'ratio': return row.ptDdRatio ?? Number.POSITIVE_INFINITY;
    case 'split': return p.profitSplitPct ?? -1;
  }
}

/** URL of the shareable side-by-side page for the given row keys. */
export function sizeCompareHref(keys: string[]): string {
  return `/compare/challenges?rows=${keys.map(encodeURIComponent).join(',')}`;
}

export function ChallengeSizeTable({ programs, compact = false }: { programs?: ChallengeProgram[]; compact?: boolean }) {
  const rows = useMemo(() => toRows(programs), [programs]);
  const [query, setQuery] = useState('');
  const [firmId, setFirmId] = useState('');
  const [steps, setSteps] = useState('');
  const [bucket, setBucket] = useState<SizeBucket>('');
  const [lossType, setLossType] = useState('');
  const [maxInr, setMaxInr] = useState('');
  const [minDaily, setMinDaily] = useState('');
  const [minSplit, setMinSplit] = useState('');
  const [refundable, setRefundable] = useState(false);
  const [inIndia, setInIndia] = useState(false);
  const [upi, setUpi] = useState(false);
  const [inrPriced, setInrPriced] = useState(false);
  const [indianMarkets, setIndianMarkets] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'price', dir: 1 });
  const [selected, setSelected] = useState<string[]>([]);

  const firmOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.program.firmId)))
      .map((id) => ({ id, name: firmById.get(id)?.name ?? String(id) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    [rows],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = rows.filter((r) => {
      const p = r.program;
      const firm = firmById.get(p.firmId);
      if (q && !`${firm?.name ?? ''} ${p.program} ${p.platforms.join(' ')}`.toLowerCase().includes(q)) return false;
      if (firmId && p.firmId !== Number(firmId)) return false;
      if (steps && p.stepType !== steps) return false;
      if (bucket && sizeBucket(r.accountSizeUsd) !== bucket) return false;
      if (lossType && p.maxLossType !== lossType) return false;
      if (maxInr && r.priceInr > Number(maxInr)) return false;
      // No daily limit counts as the most room.
      if (minDaily === 'none' && p.dailyLossPct !== null) return false;
      if (minDaily && minDaily !== 'none' && p.dailyLossPct !== null && p.dailyLossPct < Number(minDaily)) return false;
      if (minSplit && (p.profitSplitMaxPct ?? p.profitSplitPct ?? 0) < Number(minSplit)) return false;
      if (refundable && p.refundableFee !== true) return false;
      if (inIndia && p.availableInIndia !== true) return false;
      if (upi && !firm?.payment.includes('upi')) return false;
      if (inrPriced && p.priceCurrency !== 'INR') return false;
      if (indianMarkets && firm?.market !== 'india') return false;
      return true;
    });
    return filtered.sort((a, b) => {
      const va = sortValue(a, sort.key);
      const vb = sortValue(b, sort.key);
      const cmp = typeof va === 'string' ? va.localeCompare(vb as string) : va - (vb as number);
      return cmp * sort.dir || a.priceInr - b.priceInr;
    });
  }, [rows, query, firmId, steps, bucket, lossType, maxInr, minDaily, minSplit, refundable, inIndia, upi, inrPriced, indianMarkets, sort]);

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === 'split' || key === 'max' ? -1 : 1 }));
  }

  function toggleRow(key: string) {
    setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : s.length >= MAX_SIZE_COMPARE ? s : [...s, key]));
  }

  function clear() {
    setQuery(''); setFirmId(''); setSteps(''); setBucket(''); setLossType(''); setMaxInr('');
    setMinDaily(''); setMinSplit(''); setRefundable(false);
    setInIndia(false); setUpi(false); setInrPriced(false); setIndianMarkets(false);
  }

  const header = (key: SortKey, label: string, title?: string) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="pf-sort-button" onClick={() => toggleSort(key)} title={title}>
        {label}{sort.key === key ? (sort.dir === 1 ? ' ▲' : ' ▼') : ''}
      </button>
    </th>
  );

  if (!rows.length) return null;

  return (
    <div className="pf-size-table-wrap">
      {!compact && (
        <div className="pf-directory-tools" aria-label="Filter challenge account sizes">
          <div className="pf-filter-grid">
            <label className="pf-field" htmlFor="size-search">
              <span>Search</span>
              <input id="size-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Firm, program or platform" autoComplete="off" />
            </label>
            <label className="pf-field" htmlFor="size-firm">
              <span>Firm</span>
              <select id="size-firm" value={firmId} onChange={(e) => setFirmId(e.target.value)}>
                <option value="">All firms</option>
                {firmOptions.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
            <label className="pf-field" htmlFor="size-steps">
              <span>Steps</span>
              <select id="size-steps" value={steps} onChange={(e) => setSteps(e.target.value)}>
                <option value="">Any</option>
                {Object.entries(STEP_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="pf-field" htmlFor="size-bucket">
              <span>Account size</span>
              <select id="size-bucket" value={bucket} onChange={(e) => setBucket(e.target.value as SizeBucket)}>
                <option value="">Any size</option>
                <option value="small">Up to $15K (₹14L)</option>
                <option value="mid">$15K–$60K</option>
                <option value="large">$60K–$120K</option>
                <option value="xl">Over $120K</option>
              </select>
            </label>
            <label className="pf-field" htmlFor="size-loss">
              <span>Max loss type</span>
              <select id="size-loss" value={lossType} onChange={(e) => setLossType(e.target.value)}>
                <option value="">Any</option>
                {Object.entries(LOSS_TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="pf-field" htmlFor="size-max-inr">
              <span>Maximum fee (₹)</span>
              <select id="size-max-inr" value={maxInr} onChange={(e) => setMaxInr(e.target.value)}>
                <option value="">Any fee</option>
                <option value="5000">Up to ₹5,000</option>
                <option value="10000">Up to ₹10,000</option>
                <option value="25000">Up to ₹25,000</option>
                <option value="50000">Up to ₹50,000</option>
              </select>
            </label>
            <label className="pf-field" htmlFor="size-daily">
              <span>Daily loss limit</span>
              <select id="size-daily" value={minDaily} onChange={(e) => setMinDaily(e.target.value)}>
                <option value="">Any</option>
                <option value="3">3% or more</option>
                <option value="4">4% or more</option>
                <option value="5">5% or more</option>
                <option value="none">No daily limit</option>
              </select>
            </label>
            <label className="pf-field" htmlFor="size-split">
              <span>Profit split</span>
              <select id="size-split" value={minSplit} onChange={(e) => setMinSplit(e.target.value)}>
                <option value="">Any</option>
                <option value="80">80% or more</option>
                <option value="90">90% or more</option>
                <option value="100">Up to 100%</option>
              </select>
            </label>
            <label className="pf-checkbox-field"><input type="checkbox" checked={refundable} onChange={(e) => setRefundable(e.target.checked)} /> Fee refunded after passing</label>
            <label className="pf-checkbox-field"><input type="checkbox" checked={inIndia} onChange={(e) => setInIndia(e.target.checked)} /> Available in India</label>
            <label className="pf-checkbox-field"><input type="checkbox" checked={upi} onChange={(e) => setUpi(e.target.checked)} /> Pay with UPI</label>
            <label className="pf-checkbox-field"><input type="checkbox" checked={inrPriced} onChange={(e) => setInrPriced(e.target.checked)} /> Priced in INR</label>
            <label className="pf-checkbox-field"><input type="checkbox" checked={indianMarkets} onChange={(e) => setIndianMarkets(e.target.checked)} /> Indian markets (NSE/MCX)</label>
          </div>
          <div className="pf-results-row" aria-live="polite">
            <p>{visible.length} of {rows.length} account sizes</p>
            <span>{selected.length}/{MAX_SIZE_COMPARE} selected</span>
            {selected.length >= 2 && <Link className="pf-reset-button" href={sizeCompareHref(selected)}>Compare selected</Link>}
            {selected.length > 0 && <button type="button" className="pf-reset-button" onClick={() => setSelected([])}>Clear selection</button>}
            <button type="button" className="pf-reset-button" onClick={clear}>Clear filters</button>
          </div>
        </div>
      )}

      <div className="pf-table-scroll" tabIndex={0} role="region" aria-label="Challenge account sizes">
        <table className="pf-rate-table pf-size-table">
          <thead>
            <tr>
              {!compact && <th scope="col"><span className="sr-only">Compare</span></th>}
              {header('firm', compact ? 'Program' : 'Firm / program')}
              {header('size', 'Account')}
              <th scope="col">Steps</th>
              {header('target', 'Target')}
              {header('daily', 'Daily loss')}
              {header('max', 'Max loss')}
              {header('ratio', 'PT:DD', 'Phase-1 profit target ÷ max loss. Lower is easier.')}
              {header('split', 'Split')}
              {header('price', 'Fee')}
              {header('cost', 'Fee % of account', 'Fee as a % of the account size; lower is cheaper per rupee/dollar of capital.')}
              <th scope="col">Checked</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const p = r.program;
              const firm = firmById.get(p.firmId);
              const isSel = selected.includes(r.key);
              return (
                <tr key={r.key}>
                  {!compact && (
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Compare ${firm?.name ?? ''} ${p.program} ${formatAccountSize(r.size.accountSize, p.accountCurrency)}`}
                        checked={isSel}
                        disabled={!isSel && selected.length >= MAX_SIZE_COMPARE}
                        onChange={() => toggleRow(r.key)}
                      />
                    </td>
                  )}
                  <th scope="row">
                    {!compact && firm ? <Link href={getFirmPath(firm)}>{firm.name}</Link> : null}
                    <span className="pf-size-program">{p.program}</span>
                  </th>
                  <td>{formatAccountSize(r.size.accountSize, p.accountCurrency)}</td>
                  <td>{STEP_LABELS[p.stepType]}</td>
                  <td>{formatTargets(p)}</td>
                  <td>{p.dailyLossPct === null ? 'None' : `${p.dailyLossPct}%`}</td>
                  <td>{p.maxLossPct === null ? '—' : `${p.maxLossPct}%`}{p.maxLossType ? <small> {LOSS_TYPE_LABELS[p.maxLossType]}</small> : null}</td>
                  <td>{r.ptDdRatio ?? '—'}</td>
                  <td>{p.profitSplitPct === null ? '—' : `${p.profitSplitPct}%`}{p.profitSplitMaxPct && p.profitSplitMaxPct > (p.profitSplitPct ?? 0) ? <small> to {p.profitSplitMaxPct}%</small> : null}</td>
                  <td>
                    {formatMoney(r.size.price, p.priceCurrency)}
                    {p.priceCurrency !== 'INR' && <small> ≈ {formatMoney(r.priceInr, 'INR')}</small>}
                  </td>
                  <td>{r.feePctOfAccount}%</td>
                  <td><a href={p.sourceUrl} target="_blank" rel="nofollow noopener noreferrer">{formatVerified(p.verifiedAt)}</a></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="pf-table-note">
        Fees are the firm's listed price before discount codes. ₹ amounts are converted at ECB reference rates from {formatVerified(FX_DATE)}.
        “Checked” links to the official page each row was read from. Confirm on the firm's website before you buy.
      </p>
    </div>
  );
}
