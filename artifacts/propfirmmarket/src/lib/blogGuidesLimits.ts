/** Guides on one-step vs two-step challenges and daily loss limits. See blogGuides.ts for the editing rules. */
import { firms, type Firm } from '../data/firms';
import { LOSS_TYPE_LABELS, formatAccountSize, formatTargets, type ChallengeProgram, type ChallengeRow, type ProgramStepType } from './challengeData';
import { GUIDE_SLUGS, blogPath, cell, feeRows, firmCell, inr, programName, type GuideDraft } from './blogGuideKit';
import { ONE_STEP_PATH } from './guidePages';

const DATE = '2026-12-17';

/** Rows of accounts sold to traders in India. */
const indiaRows = feeRows.filter((r) => r.program.availableInIndia !== false);

/** Firms with checked rules that serve India, in alphabetical order. */
export const checkedFirms: Firm[] = firms
  .filter((f) => indiaRows.some((r) => r.program.firmId === f.id))
  .sort((a, b) => a.name.localeCompare(b.name));

export function programsOf(firmId: number): ChallengeProgram[] {
  return [...new Map(indiaRows.filter((r) => r.program.firmId === firmId).map((r) => [r.program.id, r.program])).values()];
}

export const pct = (n: number) => `${n}%`;
export const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs.join(''));
export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

// ---------------------------------------------------------------------------
// One-step or two-step
// ---------------------------------------------------------------------------
/** ₹10 lakh for rupee accounts, $100K for the rest. */
const compareSize = (p: ChallengeProgram) => (p.accountCurrency === 'INR' ? 1000000 : 100000);

/** Cheapest account of this type at the comparison size. One-step accounts must have a single target. */
function cheapestAt(firmId: number, stepType: ProgramStepType): ChallengeRow | undefined {
  return indiaRows.find(
    (r) =>
      r.program.firmId === firmId &&
      r.program.stepType === stepType &&
      r.size.accountSize === compareSize(r.program) &&
      r.program.maxLossPct !== null &&
      (stepType !== '1step' || r.program.profitTargets.length === 1),
  );
}

function rulesText(p: ChallengeProgram): string {
  const daily = p.dailyLossPct === null ? 'no daily limit' : `${pct(p.dailyLossPct)} a day`;
  const type = p.maxLossType ? ` (${LOSS_TYPE_LABELS[p.maxLossType].toLowerCase()})` : '';
  return `Target ${formatTargets(p)}. Loss ${daily}, ${pct(p.maxLossPct!)} in total${type}.`;
}

export function stepPairs() {
  return checkedFirms
    .flatMap((firm) => {
      const two = cheapestAt(firm.id, '2step');
      const one = cheapestAt(firm.id, '1step');
      return two && one ? [{ firm, two, one, ratio: one.priceInr / two.priceInr }] : [];
    })
    .sort((a, b) => a.two.priceInr - b.two.priceInr);
}

export function buildStepGuide(): GuideDraft {
  const pairs = stepPairs();
  const n = pairs.length;
  const cheaper = pairs.filter((p) => p.ratio < 1).length;
  const dearer = pairs.filter((p) => p.ratio > 1).length;
  const tighterTotal = pairs.filter((p) => p.one.program.maxLossPct! < p.two.program.maxLossPct!).length;
  const tighterDaily = pairs.filter((p) => (p.one.program.dailyLossPct ?? 100) < (p.two.program.dailyLossPct ?? 100)).length;
  const trails = pairs.filter((p) => p.one.program.maxLossType !== 'static' && p.two.program.maxLossType === 'static').length;
  const ratioOf = (r: ChallengeRow) => r.program.profitTargets[0] / r.program.maxLossPct!;
  const oneRatio = median(pairs.map((p) => ratioOf(p.one)));
  const twoRatio = median(pairs.map((p) => ratioOf(p.two)));
  const totalTwo = median(pairs.map((p) => p.two.program.profitTargets.reduce((a, b) => a + b, 0)));
  const ex = pairs.find((p) => p.two.program.accountCurrency === 'INR') ?? pairs[0];
  const exSize = compareSize(ex.two.program);
  const room = (r: ChallengeRow) => (r.size.accountSize * r.program.maxLossPct!) / 100;
  const money = (r: ChallengeRow, x: number) => (r.program.accountCurrency === 'INR' ? inr(x) : formatAccountSize(x, r.program.accountCurrency));
  return {
    slug: GUIDE_SLUGS.steps,
    title: 'One-step or two-step prop firm challenge: which should you buy?',
    seoTitle: 'One-Step vs Two-Step Prop Firm Challenge',
    description: `A one-step challenge has one target but less room to lose. Fees and rules compared at ${n} firms that sell both, with a rupee example.`,
    category: 'Comparison',
    emoji: '🪜',
    tags: ['One-step', 'Two-step', 'Fees', 'Rules'],
    published: DATE,
    checked: DATE,
    intro: [
      `A two-step challenge makes you hit two profit targets, one after the other. A one-step has a single target, so you can be funded sooner. We compared both at the ${n} firms that sell each type and serve traders in India.`,
      `The one-step is not simply the faster version. It was cheaper at ${cheaper} of the ${n} firms${dearer ? ` and dearer at ${dearer}` : ''}, but it allowed a smaller total loss at ${tighterTotal} and a smaller daily loss at ${tighterDaily}.`,
    ],
    sections: [
      {
        id: 'fees',
        heading: 'Fees for the same account size',
        table: {
          columns: ['Firm', 'Size', 'Two-step', 'One-step'],
          rows: pairs.map((p) => [
            firmCell(p.firm),
            cell(formatAccountSize(p.two.size.accountSize, p.two.program.accountCurrency)),
            { text: inr(p.two.priceInr), small: programName(p.two) },
            { text: inr(p.one.priceInr), small: `${programName(p.one)}, ${Math.round(p.ratio * 100)}% of two-step` },
          ]),
          note: 'The cheapest plan of each type at ₹10 lakh for rupee accounts and $100K for dollar accounts, at list price before sales and codes, in rupees at our reference rate. Lowest two-step fee first.',
        },
      },
      {
        id: 'rules',
        heading: 'What each one asks of you',
        table: {
          columns: ['Firm', 'Two-step', 'One-step'],
          rows: pairs.map((p) => [firmCell(p.firm), cell(rulesText(p.two.program)), cell(rulesText(p.one.program))]),
          note: `"Trailing" means the loss limit rises as your account grows. At ${trails} of these firms the one-step limit trails while the two-step limit stays fixed.`,
        },
      },
      {
        id: 'ratio',
        heading: 'The number that matters: target against room',
        paragraphs: [
          `Divide the profit target by the total loss you are allowed. The lower the result, the more room you have to be wrong on the way to the target.`,
          `Across these firms, a one-step asks you to make a median of ${Number(oneRatio.toFixed(2))}% for every 1% you may lose. The first step of a two-step asks ${Number(twoRatio.toFixed(2))}%. The two-step then asks for a second target, usually smaller, a median of ${totalTwo}% across both steps.`,
          `Take ${ex.firm.name} at ${formatAccountSize(exSize, ex.two.program.accountCurrency)}. On the two-step you may lose ${money(ex.two, room(ex.two))} in total. On the one-step you may lose ${money(ex.one, room(ex.one))}.`,
        ],
      },
      {
        id: 'choose',
        heading: 'Which one fits you',
        table: {
          columns: ['', 'Two-step', 'One-step'],
          rows: [
            [cell('Choose it if'), cell('You want the most room to lose and can wait for two targets'), cell('You keep losses small and want to be funded sooner')],
            [cell('Avoid it if'), cell('You lose interest or take risks after the first target'), cell('Your account often swings by more than 2% to 3% in a day')],
            [cell('Main risk'), cell('Failing the second step after passing the first'), cell('A smaller or trailing limit ends the account after one bad day')],
          ],
        },
      },
      {
        id: 'before',
        heading: 'Check these before you pay',
        items: [
          'Whether the loss limit is fixed or trailing. A trailing limit on a one-step can close an account that is in profit.',
          'How the daily limit is counted and when it resets in Indian time.',
          'Whether the funded account keeps the challenge limits or changes them.',
          'The minimum number of trading days. A single target does not always mean you can pass in a day.',
          'Whether the fee is returned with a payout, and with which one.',
        ],
      },
    ],
    faq: [
      { q: 'Is a one-step challenge easier than a two-step?', a: 'Not usually. There is one target instead of two, but at most firms we checked the one-step gives you less room to lose, and some limits trail your profit. It suits traders whose losses are already small.' },
      { q: 'Is a one-step challenge cheaper?', a: `At ${cheaper} of the ${n} firms we compared, yes, for the same account size. The fees table shows each firm.` },
      { q: 'Do I get the same funded account after either one?', a: 'Often, but not always. Some firms keep the challenge loss limits once you are funded and some change the split or payout timing. Read the funded account terms for the plan you buy.' },
      { q: 'What about instant funding?', a: 'Instant accounts skip the challenge but usually cost more and allow a smaller loss. Our instant funding guide compares the fees.' },
    ],
    links: [
      { href: ONE_STEP_PATH, label: 'One-step prop firms compared' },
      { href: blogPath(GUIDE_SLUGS.instant), label: 'Instant funding or evaluation' },
      { href: blogPath(GUIDE_SLUGS.drawdown), label: 'Trailing and static drawdown explained' },
      { href: blogPath(GUIDE_SLUGS.daily), label: 'How daily loss limits are calculated' },
    ],
  };
}

// ---------------------------------------------------------------------------
// Daily loss limits
// ---------------------------------------------------------------------------
export const DAILY_EXAMPLE = { size: 1000000, closed: 1040000, equity: 1060000, limitPct: 4 };

/** Where the day's floor sits under each counting method. */
export function dailyFloors({ size, closed, equity, limitPct } = DAILY_EXAMPLE) {
  const share = (base: number) => (base * limitPct) / 100;
  return [
    { method: `${limitPct}% of the starting size, from the day's opening balance`, floor: closed - share(size) },
    { method: `${limitPct}% of the day's opening balance`, floor: closed - share(closed) },
    { method: `${limitPct}% of the starting size, from the higher of balance or equity`, floor: equity - share(size) },
    { method: `${limitPct}% of the higher of balance or equity`, floor: equity - share(equity) },
  ].map((m) => ({ ...m, room: equity - m.floor }));
}

/** Reset times written in the firms' terms, and the same time in India. */
const RESETS: { test: RegExp; label: string; ist: string }[] = [
  { test: /00:00 UTC|midnight UTC/i, label: 'Midnight UTC', ist: '5:30 am' },
  { test: /22:00 UTC/i, label: '10 pm UTC', ist: '3:30 am' },
  { test: /GMT\+2/i, label: 'Midnight GMT+2', ist: '3:30 am' },
  { test: /5 pm (New York|EST)|17:00 EST/i, label: '5 pm New York', ist: '3:30 am (2:30 am from mid-March to early November)' },
  { test: /CE\(S\)T|CET/i, label: 'Midnight Central European time', ist: '4:30 am (3:30 am from late March to late October)' },
  { test: /16:15 CT/i, label: '4:15 pm Chicago', ist: '3:45 am (2:45 am from mid-March to early November)' },
  { test: /(server|platform) time/i, label: 'Midnight on the trading server', ist: 'Depends on the server. Ask the firm' },
];

function resetRows() {
  return RESETS.flatMap((r) => {
    const names = checkedFirms.filter((f) => programsOf(f.id).some((p) => p.dailyLossBasis && r.test.test(p.dailyLossBasis)));
    return names.length ? [[cell(r.label), cell(r.ist), cell(names.map((f) => f.name).join(', '))]] : [];
  });
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Firm, the daily limits across its accounts, and how its main account counts it. */
function dailyRows() {
  return checkedFirms.map((firm) => {
    const progs = programsOf(firm.id);
    const pcts = [...new Set(progs.flatMap((p) => (p.dailyLossPct === null ? [] : [p.dailyLossPct])))].sort((a, b) => a - b);
    const none = progs.some((p) => p.dailyLossPct === null);
    const limit = pcts.length ? `${pcts.map(pct).join(', ')}${none ? '; none on some accounts' : ''}` : 'None';
    const counts = new Map<string, number>();
    for (const p of progs) if (p.dailyLossBasis) counts.set(p.dailyLossBasis, (counts.get(p.dailyLossBasis) ?? 0) + 1);
    const basis = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
    return [firmCell(firm), cell(limit), cell(basis ? capital(basis) : 'Not stated on the pages we read')];
  });
}

export function buildDailyLossGuide(): GuideDraft {
  const e = DAILY_EXAMPLE;
  const floors = dailyFloors();
  const openCounts = checkedFirms.filter((f) => programsOf(f.id).some((p) => /open (P\/L|trades)|equity falls/i.test(p.dailyLossBasis ?? ''))).map((f) => f.name);
  const pause = checkedFirms.filter((f) => programsOf(f.id).some((p) => /pause/i.test(p.dailyLossBasis ?? ''))).map((f) => f.name);
  const minRoom = Math.min(...floors.map((f) => f.room));
  const maxRoom = Math.max(...floors.map((f) => f.room));
  return {
    slug: GUIDE_SLUGS.daily,
    title: 'Prop firm daily loss limits: how they are counted, firm by firm',
    seoTitle: 'Prop Firm Daily Loss Limit: How It Is Counted',
    description: 'The same 4% daily loss limit can leave you very different room. See the four ways firms count it, reset times in IST and the rule at each firm.',
    category: 'Strategy',
    emoji: '📉',
    tags: ['Daily loss', 'Rules', 'Risk'],
    published: DATE,
    checked: DATE,
    intro: [
      'A daily loss limit caps how much your account may fall in one trading day. Cross it, even for a moment, and most firms close the account, so one bad session can end a challenge.',
      `The percentage is only half of the rule. Firms count it from different starting points and reset it at different times, so the same ${e.limitPct}% can leave you anywhere from ${inr(minRoom)} to ${inr(maxRoom)} of room in our example below.`,
    ],
    sections: [
      {
        id: 'example',
        heading: 'One account, four answers',
        paragraphs: [
          `You bought a ${inr(e.size)} account. Yesterday you closed at a balance of ${inr(e.closed)}, but one trade is still open, and at the daily reset your equity is ${inr(e.equity)}. The limit is ${e.limitPct}%. This is how far your equity may fall today.`,
        ],
        table: {
          columns: ['How the firm counts it', 'Account closes below', 'Room from here'],
          rows: floors.map((f) => [cell(capital(f.method)), cell(inr(f.floor)), cell(inr(f.room))]),
          note: 'Equity is your balance plus the profit or loss on open trades. "Room from here" is the fall from the equity at the reset.',
        },
      },
      {
        id: 'methods',
        heading: 'What the four methods mean for you',
        items: [
          'From the opening balance: open profit at the reset is not protected. If the open trade gives it back, that fall counts against today\'s limit.',
          'From the higher of balance or equity: open profit at the reset becomes the new starting point. A trade carried overnight can use up a large part of tomorrow\'s limit just by returning to where it was.',
          'Of the starting size: the amount stays the same however much the account grows.',
          'Of the day\'s balance or equity: the amount grows with the account, and shrinks after losses.',
        ],
      },
      {
        id: 'open',
        heading: 'Open losses usually count',
        paragraphs: [
          `Most limits are checked against equity, not just closed trades. A trade that dips below the floor and then recovers can still close the account.${openCounts.length ? ` ${list(openCounts)} say so in their rules.` : ''}`,
          `A few firms use a softer rule.${pause.length ? ` At ${list(pause)}, some accounts have a daily pause: reaching it stops trading for the rest of the day but does not end the account.` : ''} Read which one your plan has.`,
        ],
      },
      {
        id: 'reset',
        heading: 'When the day resets, in Indian time',
        paragraphs: ['Every firm whose rules give a reset time uses a clock outside India, so the trading day usually ends in the early hours of the morning in IST. The firms not listed here did not state a time on the pages we read.'],
        table: {
          columns: ['Firm\'s reset time', 'In India (IST)', 'Firms that use it'],
          rows: resetRows(),
          note: 'Based on the wording in each firm\'s rules. The US and European times move by an hour when those regions change their clocks; India does not.',
        },
      },
      {
        id: 'firms',
        heading: 'The daily limit at each firm',
        paragraphs: ['The limits across each firm\'s accounts, and how its rules say the limit is counted. Where a firm counts it differently on different accounts, we show the most common method.'],
        table: {
          columns: ['Firm', 'Daily limit', 'How it is counted'],
          rows: dailyRows(),
          note: 'From each firm\'s own website. "Not stated" means we did not find the method on the pages we read. Ask support in writing before you buy.',
        },
      },
      {
        id: 'trade',
        heading: 'How to stay inside it',
        items: [
          'Set your own daily stop at about three quarters of the firm\'s limit. On a ₹10 lakh account with a 4% limit, stop at ₹30,000.',
          'Add up the worst case of every open trade before you take a new one. The limit applies to all of them together.',
          'Know the reset time in IST. A loss at 3 am and a loss at 4 am can fall on different "days".',
          'Before the reset, decide whether to hold open profit overnight if your firm counts from the higher of balance or equity.',
          'Count charges. Commissions and overnight fees usually reduce equity too.',
        ],
      },
    ],
    faq: [
      { q: 'What is a daily loss limit in a prop firm?', a: 'The most your account may fall in one trading day. It is usually 3% to 5% of the account. Crossing it closes the account at most firms.' },
      { q: 'Does the daily loss limit include open trades?', a: 'At most firms, yes. The limit is checked against equity, which includes the loss on open trades, so a trade can break it before you close it.' },
      { q: 'When does the daily loss limit reset in India?', a: 'At the firm\'s own reset time, not at midnight in India. Midnight UTC is 5:30 am IST, and 5 pm New York time is 3:30 am IST for most of the Indian winter.' },
      { q: 'What is the difference between daily loss and maximum drawdown?', a: 'Daily loss limits your fall in one day. Maximum drawdown limits your total fall over the life of the account. You must stay inside both.' },
      { q: 'Does a profitable day increase my daily loss limit?', a: 'Only if the firm counts the limit as a percentage of the day\'s balance or equity. If it is a percentage of the starting size, the amount stays the same.' },
    ],
    links: [
      { href: blogPath(GUIDE_SLUGS.drawdown), label: 'Trailing and static drawdown explained' },
      { href: '/drawdown-calculator', label: 'Drawdown calculator' },
      { href: blogPath(GUIDE_SLUGS.steps), label: 'One-step or two-step challenge' },
    ],
  };
}
