import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'wouter';
import { firms } from '@/data/firms';
import { verifiedPrograms } from '@/data/verifiedChallenges';
import { analytics } from '@/lib/analytics';
import {
  LOSS_TYPE_LABELS,
  STEP_LABELS,
  formatAccountSize,
  formatMoney,
  formatTargets,
  formatVerified,
  type PriceCurrency,
} from '@/lib/challengeData';
import { feeText, rowFirm } from '@/lib/cheapestPage';
import { getFirmPath } from '@/lib/firmService';
import {
  FOREX_PAIRS,
  INDEX_LOTS,
  drawdown,
  findAccounts,
  forexLots,
  indexLots,
  isTrailing,
  lossesToReach,
  type FinderMarket,
} from '@/lib/tradeTools';

const num = (text: string) => (text.trim() === '' ? NaN : Number(text));
const money = (value: number, currency: PriceCurrency) => formatMoney(Math.round(value * 100) / 100, currency);

/** Reports the first change in a tool, once per visit to the page. */
function useToolUse(tool: string) {
  const sent = useRef(false);
  return () => {
    if (sent.current) return;
    sent.current = true;
    analytics.track('tool_used', { tool });
  };
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return <div className="pf-field"><label htmlFor={id}>{label}</label>{children}</div>;
}

function NumberField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field id={id} label={label}>
      <input id={id} type="number" inputMode="decimal" min="0" step="any" value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function Select<T extends string>({ id, label, value, onChange, options }: {
  id: string;
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: ReadonlyArray<readonly [T, string]>;
}) {
  return (
    <Field id={id} label={label}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </Field>
  );
}

function Result({ headline, warn, facts, notes }: { headline: string; warn?: boolean; facts: Array<[string, string]>; notes: string[] }) {
  return (
    <div className="pf-tool-result" aria-live="polite">
      <p className={`pf-tool-headline${warn ? ' pf-tool-headline-warn' : ''}`}>{headline}</p>
      {facts.length > 0 && (
        <dl className="pf-firm-facts pf-tool-facts">
          {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
      {notes.map((n) => <p className="pf-table-note" key={n}>{n}</p>)}
    </div>
  );
}

// ---------------------------------------------------------------------------
type Side = 'buy' | 'other';

export function PositionSizeTool() {
  const used = useToolUse('position_size');
  const [market, setMarket] = useState<string>('nifty');
  const [side, setSide] = useState<Side>('buy');
  const [account, setAccount] = useState('1000000');
  const [risk, setRisk] = useState('1');
  const [entry, setEntry] = useState('150');
  const [stop, setStop] = useState('120');
  const [customLot, setCustomLot] = useState('');
  const [dailyPct, setDailyPct] = useState('3');

  const pair = FOREX_PAIRS.find((p) => p.id === market);
  const index = INDEX_LOTS.find((m) => m.id === market);
  const currency: PriceCurrency = pair ? 'USD' : 'INR';
  const lotSize = index?.lot ?? num(customLot);
  const buying = !pair && side === 'buy';
  const stopDistance = Math.round(Math.abs(num(entry) - num(stop)) * 1e6) / 1e6;
  const wrongSide = buying && num(stop) >= num(entry);

  const changeMarket = (next: string) => {
    const nextPair = FOREX_PAIRS.find((p) => p.id === next);
    // Rupee and dollar figures are not interchangeable, so start the new market from clean numbers.
    if (Boolean(nextPair) !== Boolean(pair)) {
      setAccount(nextPair ? '10000' : '1000000');
      setEntry(nextPair ? '' : '150');
      setStop(nextPair ? '' : '120');
    } else if (nextPair) {
      setEntry('');
      setStop('');
    }
    setMarket(next);
  };

  const fx = pair ? forexLots({ account: num(account), riskPct: num(risk), entry: num(entry), stop: num(stop), pair }) : null;
  const inr = pair || wrongSide ? null : indexLots({ account: num(account), riskPct: num(risk), stopPoints: stopDistance, lotSize, premium: buying ? num(entry) : undefined });
  const result = fx ?? inr;
  const losses = lossesToReach(num(dailyPct), num(risk));

  const unit = pair ? (market === 'XAUUSD' ? 'ounces' : 'units') : 'units';
  const notes: string[] = [];
  if (result) {
    if (result.lots === 0 && !result.limitedByCash) notes.push(`The smallest size would lose more than you want to risk: ${pair ? `0.01 lots loses ${money(result.lossPerLot / 100, currency)}` : `one lot loses ${money(result.lossPerLot, currency)}`}. Use a closer stop, or skip the trade.`);
    if (inr?.limitedByCash) notes.push('The size is limited by the account balance, because you pay the full premium when you buy options.');
    if (losses) notes.push(`At ${risk}% risk per trade, ${losses} full loss${losses === 1 ? '' : 'es'} in a row reach${losses === 1 ? 'es' : ''} a ${dailyPct}% daily limit.`);
    if (pair) notes.push(`Uses ${pair.contract.toLocaleString('en-US')} ${unit} per standard lot. Check the contract size in your platform, because some firms use a different one.`);
    else notes.push('Margin, brokerage and taxes are not included.');
  }

  return (
    <section className="pf-directory-tools" aria-label="Position size calculator" onChange={used}>
      <div className="pf-filter-grid pf-tool-grid">
        <Field id="ps-market" label="Market">
          <select id="ps-market" value={market} onChange={(e) => changeMarket(e.target.value)}>
            <optgroup label="India">
              {INDEX_LOTS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              <option value="custom">Stock or other contract</option>
            </optgroup>
            <optgroup label="Forex and gold">
              {FOREX_PAIRS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </optgroup>
          </select>
        </Field>
        {!pair && <Select<Side> id="ps-side" label="Trade" value={side} onChange={setSide} options={[['buy', 'Buying options'], ['other', 'Futures or selling options']]} />}
        {market === 'custom' && <NumberField id="ps-lot" label="Units in one lot" value={customLot} onChange={setCustomLot} />}
        <NumberField id="ps-account" label={`Account size (${pair ? '$' : '₹'})`} value={account} onChange={setAccount} />
        <NumberField id="ps-risk" label="Risk per trade (%)" value={risk} onChange={setRisk} />
        <NumberField id="ps-entry" label={buying ? 'Premium you pay (₹)' : 'Entry price'} value={entry} onChange={setEntry} />
        <NumberField id="ps-stop" label={buying ? 'Premium at your stop (₹)' : 'Stop-loss price'} value={stop} onChange={setStop} />
        <NumberField id="ps-daily" label="Daily loss limit (%)" value={dailyPct} onChange={setDailyPct} />
      </div>
      {result ? (
        <Result
          headline={`${fx ? result.lots.toFixed(2) : result.lots} lot${result.lots === 1 ? '' : 's'}`}
          warn={result.lots === 0}
          facts={[
            ['Quantity', `${result.units.toLocaleString(pair ? 'en-US' : 'en-IN')} ${unit}`],
            ['Loss if the stop is hit', money(result.actualRisk, currency)],
            ['Most you want to lose', money(result.riskAmount, currency)],
            ['Stop distance', fx ? `${fx.pips} pips` : `${stopDistance} points`],
            ...(buying ? [['Premium to pay', money(num(entry) * result.units, 'INR')] as [string, string]] : []),
          ]}
          notes={notes}
        />
      ) : (
        <Result
          headline="Fill in the numbers"
          facts={[]}
          notes={[wrongSide && num(stop) > 0 ? 'When you buy an option, the stop must be below the premium you pay.' : 'Enter your entry price and stop-loss to see the size.']}
        />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
const programFirms = firms
  .filter((f) => verifiedPrograms.some((p) => p.firmId === f.id))
  .sort((a, b) => a.name.localeCompare(b.name));

export function DrawdownTool() {
  const used = useToolUse('drawdown');
  const [firmId, setFirmId] = useState(String(programFirms[0].id));
  const programs = verifiedPrograms.filter((p) => p.firmId === Number(firmId));
  const [programId, setProgramId] = useState(programs[0].id);
  const program = programs.find((p) => p.id === programId) ?? programs[0];
  const [sizeText, setSizeText] = useState('');
  const size = program.sizes.find((s) => String(s.accountSize) === sizeText)?.accountSize ?? program.sizes[0].accountSize;
  const [dayStart, setDayStart] = useState('');
  const [peak, setPeak] = useState('');
  const [current, setCurrent] = useState('');
  const [risk, setRisk] = useState('1');

  // A new account starts at its own balance.
  useEffect(() => {
    setDayStart(String(size));
    setPeak(String(size));
    setCurrent(String(size));
  }, [program.id, size]);

  const trailing = isTrailing(program);
  const currency = program.accountCurrency;
  const symbol = currency === 'INR' ? '₹' : '$';
  const result = drawdown({ program, accountSize: size, dayStart: num(dayStart), peak: trailing ? num(peak) : size, current: num(current) });
  const broken = result?.room != null && result.room <= 0;
  const losses = result?.room ? lossesToReach(result.room, (size * num(risk)) / 100) : null;
  // Below both levels, the maximum loss matters more: it ends the account.
  const maxBroken = result?.maxLevel != null && num(current) <= result.maxLevel;
  const limitName = result?.first === 'daily' && !maxBroken ? 'daily loss limit' : 'maximum loss limit';

  const notes: string[] = [];
  if (result) {
    if (losses) notes.push(`If you risk ${risk}% of the account per trade, ${losses} full loss${losses === 1 ? '' : 'es'} in a row would reach it.`);
    if (trailing && num(peak) < Math.max(num(dayStart), num(current))) notes.push('Your high point is lower than another balance you entered. Check it, because the trailing limit follows the high point.');
    if (result.dailyBasisUnclear) notes.push('We found no clear statement of which balance the daily percentage applies to, so we used the smaller of the starting balance and today\'s opening balance.');
    if (result.maxTypeUnclear) notes.push('The firm does not say whether the maximum loss is static or trailing. This is the static level. If it trails, the real level is higher once you are in profit.');
    if (program.dailyLossBasis) notes.push(`Daily loss rule: ${program.dailyLossPct === null ? '' : `${program.dailyLossPct}% `}${program.dailyLossBasis}.`);
    for (const n of program.notes ?? []) if (/loss|trail/i.test(n)) notes.push(n);
    notes.push(`Rules read from the firm's website on ${formatVerified(program.verifiedAt)}. Funded accounts can have tighter limits.`);
  }

  return (
    <section className="pf-directory-tools" aria-label="Drawdown calculator" onChange={used}>
      <div className="pf-filter-grid pf-tool-grid">
        <Select id="dd-firm" label="Prop firm" value={firmId} onChange={setFirmId} options={programFirms.map((f) => [String(f.id), f.name] as const)} />
        <Select id="dd-program" label="Account type" value={program.id} onChange={setProgramId} options={programs.map((p) => [p.id, p.program] as const)} />
        <Select id="dd-size" label="Account size" value={String(size)} onChange={setSizeText} options={program.sizes.map((s) => [String(s.accountSize), formatAccountSize(s.accountSize, currency)] as const)} />
        <NumberField id="dd-start" label={`Balance at the start of today (${symbol})`} value={dayStart} onChange={setDayStart} />
        {trailing && <NumberField id="dd-peak" label={`High point so far (${symbol})`} value={peak} onChange={setPeak} />}
        <NumberField id="dd-now" label={`Equity now (${symbol})`} value={current} onChange={setCurrent} />
        <NumberField id="dd-risk" label="Risk per trade (%)" value={risk} onChange={setRisk} />
      </div>
      {result ? (
        <Result
          headline={result.room === null ? 'No loss limit listed' : broken ? `The ${limitName} is already broken` : `${money(result.room, currency)} left before the ${limitName}`}
          warn={broken}
          facts={[
            ['Daily limit is broken at', result.dailyLevel === null ? 'None listed' : money(result.dailyLevel, currency)],
            ['Daily loss allowed', result.dailyAmount === null ? 'None listed' : money(result.dailyAmount, currency)],
            ['Account fails at', result.maxLevel === null ? 'Not confirmed' : `${money(result.maxLevel, currency)}${result.locked ? ' (stops here)' : ''}`],
            ['Maximum loss rule', program.maxLossPct === null ? 'Not confirmed' : `${program.maxLossPct}%${program.maxLossType ? ` ${LOSS_TYPE_LABELS[program.maxLossType].replace('EOD', 'end-of-day').toLowerCase()}` : ''}`],
          ]}
          notes={notes}
        />
      ) : (
        <Result headline="Fill in the numbers" facts={[]} notes={['Enter your balances to see the limits.']} />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
const LAKH = 100000;
/** Account size bands in rupees. Dollar accounts are converted. */
const SIZE_BANDS = [
  ['any', 'Any size', 0, 0],
  ['s', 'Up to ₹1 lakh', 0, LAKH],
  ['m', '₹1 lakh to ₹5 lakh', LAKH, 5 * LAKH],
  ['l', '₹5 lakh to ₹15 lakh', 5 * LAKH, 15 * LAKH],
  ['xl', '₹15 lakh or more', 15 * LAKH, 0],
] as const;
const PAGE = 9;
type Start = 'any' | 'challenge' | 'instant';

export function FinderTool() {
  const used = useToolUse('finder');
  const [market, setMarket] = useState<FinderMarket>('options');
  const [start, setStart] = useState<Start>('any');
  const [band, setBand] = useState<string>('any');
  const [maxFee, setMaxFee] = useState('0');
  const [sellOptions, setSell] = useState(false);
  const [overnight, setOvernight] = useState(false);
  const [payByUpi, setUpi] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const [, , minSize, maxSize] = SIZE_BANDS.find((b) => b[0] === band)!;
  const matches = findAccounts({ market, start, minSize, maxSize, maxFee: Number(maxFee), sellOptions, overnight, payByUpi });
  const clear = matches.filter((m) => m.checks.length === 0).length;

  return (
    <>
      <section className="pf-directory-tools" aria-label="Prop firm finder" onChange={() => { used(); setShown(PAGE); }}>
        <div className="pf-filter-grid pf-tool-grid">
          <Select<FinderMarket> id="pf-market" label="What do you trade?" value={market} onChange={setMarket} options={[['options', 'Index options (NIFTY, BANK NIFTY)'], ['futures', 'Index futures'], ['stocks', 'Indian stocks'], ['forex', 'Forex and CFDs']]} />
          <Select<Start> id="pf-start" label="How do you want to start?" value={start} onChange={setStart} options={[['any', 'Either way'], ['challenge', 'A challenge'], ['instant', 'Instant funding']]} />
          <Select id="pf-size" label="Account size" value={band} onChange={setBand} options={SIZE_BANDS.map((b) => [b[0] as string, b[1]] as const)} />
          <Select id="pf-fee" label="Most you want to pay" value={maxFee} onChange={setMaxFee} options={[['0', 'Any fee'], ['1500', '₹1,500'], ['3000', '₹3,000'], ['5000', '₹5,000'], ['10000', '₹10,000'], ['25000', '₹25,000']]} />
          {market === 'options' && <label className="pf-checkbox-field"><input type="checkbox" checked={sellOptions} onChange={(e) => setSell(e.target.checked)} />I sell options</label>}
          <label className="pf-checkbox-field"><input type="checkbox" checked={overnight} onChange={(e) => setOvernight(e.target.checked)} />I hold trades overnight</label>
          <label className="pf-checkbox-field"><input type="checkbox" checked={payByUpi} onChange={(e) => setUpi(e.target.checked)} />I want to pay by UPI</label>
        </div>
        <div className="pf-results-row" aria-live="polite">
          <p>{matches.length === 0 ? 'No account fits' : `${clear} clear fit${clear === 1 ? '' : 's'}${matches.length > clear ? `, ${matches.length - clear} with a point to confirm` : ''}`}</p>
        </div>
      </section>

      {matches.length === 0 && <p className="pf-table-note">No account we have checked meets all of these needs. Try a higher budget, another size, or fewer boxes.</p>}
      {market === 'forex' && matches.length > 0 && (
        <p className="pf-table-note">
          The RBI allows residents to trade forex only with authorised persons and platforms. <Link className="pf-back-link" href="/blog/is-prop-firm-trading-legal-in-india">Read this before you pay</Link>
        </p>
      )}
      <div className="pf-firm-grid">
        {matches.slice(0, shown).map(({ row, checks }) => {
          const firm = rowFirm(row)!;
          const { program, size } = row;
          const facts: Array<[string, string]> = [
            ['Fee', feeText(row)],
            ['Account', formatAccountSize(size.accountSize, program.accountCurrency)],
            ['Profit target', formatTargets(program)],
            ['Maximum loss', program.maxLossPct === null ? 'Not confirmed' : `${program.maxLossPct}%${isTrailing(program) ? ' trailing' : ''}`],
            ['Daily loss', program.dailyLossPct === null ? 'None listed' : `${program.dailyLossPct}%`],
            ['Type', STEP_LABELS[program.stepType]],
          ];
          return (
            <article className="pf-firm-card" key={program.id}>
              <div className="pf-firm-card-title">
                <h2><Link href={getFirmPath(firm)}>{firm.name}</Link></h2>
                <p>{program.program}</p>
              </div>
              <dl className="pf-firm-facts pf-tool-card-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              {checks.map((c) => <p className="pf-tool-check" key={c}>Confirm: {c}</p>)}
              <div className="pf-firm-card-actions"><Link className="btn btn-o" href={getFirmPath(firm)}>Fees and rules</Link></div>
            </article>
          );
        })}
      </div>
      {matches.length > shown && (
        <p className="pf-tool-more"><button type="button" className="btn btn-o" onClick={() => setShown(matches.length)}>Show all {matches.length}</button></p>
      )}
    </>
  );
}
