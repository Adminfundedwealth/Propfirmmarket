/** Guides on consistency rules, instant funding costs and payouts. See blogGuides.ts for the editing rules. */
import { firms, type Firm } from '../data/firms';
import { getIndianFirmProfile, type SourceLink } from '../data/indianFirmProfiles';
import { formatAccountSize, formatSplit, formatTargets, type ChallengeRow, type ProgramStepType } from './challengeData';
import { rowFirm } from './cheapestPage';
import { isOwnFirm } from './firmContent';
import { GUIDE_SLUGS, SAME_FACTS_DISCLOSURE, blogPath, cell, feeRows, firmCell, inr, programName, type GuideDraft } from './blogGuideKit';
import { INSTANT_PATH, UPI_PATH, type GuideCell } from './guidePages';
import { SEBI_SOURCE, getIndiaFacts } from './indiaPage';

const DATE = '2026-12-13';

/** Firms with checked rules, in alphabetical order. */
const checkedFirms: Firm[] = firms
  .filter((f) => feeRows.some((r) => r.program.firmId === f.id))
  .sort((a, b) => a.name.localeCompare(b.name));

/** One row per program of a firm. */
function programsOf(firmId: number): ChallengeRow[] {
  const rows = feeRows.filter((r) => r.program.firmId === firmId);
  return rows.filter((row, i) => rows.findIndex((r) => r.program.id === row.program.id) === i);
}

// ---------------------------------------------------------------------------
// Consistency rules
// ---------------------------------------------------------------------------
const BEST_DAY = 20000;
const SO_FAR = 40000;

/** Program names. Account sizes are added where one name covers programs with different rules. */
function accountNames(rows: ChallengeRow[], all: ChallengeRow[]): string {
  const names = rows.map((row) => {
    const name = programName(row);
    const shared = all.some((r) => !rows.includes(r) && programName(r) === name);
    const sizes = row.program.sizes.map((z) => z.accountSize);
    const size = (n: number) => formatAccountSize(n, row.program.accountCurrency);
    const [low, high] = [size(Math.min(...sizes)), size(Math.max(...sizes))];
    return shared ? `${name} (${low === high ? low : `${low} to ${high}`})` : name;
  });
  return [...new Set(names)].join(', ');
}

/** Firm, accounts, rule. Accounts with the same rule share a row. */
function consistencyRows(): GuideCell[][] {
  return checkedFirms.flatMap((firm) => {
    const byRule = new Map<string, ChallengeRow[]>();
    for (const row of programsOf(firm.id)) {
      const rule = row.program.consistencyRule;
      if (rule) byRule.set(rule, [...(byRule.get(rule) ?? []), row]);
    }
    const rules = [...byRule].map(([rule, rows]) => [firmCell(firm), cell(accountNames(rows, [...byRule.values()].flat())), cell(rule)]);
    // Some firms state the payout rule apart from the challenge rule.
    if (![...byRule.keys()].some((rule) => /best day/i.test(rule))) {
      for (const text of getIndianFirmProfile(firm.id)?.payoutConditions.filter((t) => /best day|daily profit/i.test(t)) ?? []) {
        rules.push([firmCell(firm), cell('Funded account'), cell(text)]);
      }
    }
    return rules.length ? rules : [[firmCell(firm), cell('All accounts we checked'), cell('None found')]];
  });
}

export function buildConsistencyGuide(): GuideDraft {
  const totalFor = (pct: number) => Math.ceil((BEST_DAY * 100) / pct);
  return {
    slug: GUIDE_SLUGS.consistency,
    title: 'Prop firm consistency rules, firm by firm',
    seoTitle: 'Prop Firm Consistency Rules, Firm by Firm',
    description: 'A consistency rule limits how much of your profit can come from one day. See the formula, a rupee example and the rule at each firm we have checked.',
    category: 'Strategy',
    emoji: '📏',
    tags: ['Consistency rule', 'Rules', 'Payouts'],
    published: DATE,
    checked: DATE,
    intro: [
      'A consistency rule limits how much of your profit may come from a single day, or sometimes a single trade. Break it and you usually do not lose the account. Your payout waits until other days catch up.',
      'The sum is simple: best day ÷ total profit × 100. If the rule is 30% and your best day made half of your profit, you are not ready to withdraw.',
    ],
    disclosure: SAME_FACTS_DISCLOSURE,
    sections: [
      {
        id: 'example',
        heading: 'What one good day costs you',
        paragraphs: [
          `Say your best day on NIFTY options made ${inr(BEST_DAY)} and your total profit is ${inr(SO_FAR)}. Your best day is ${(BEST_DAY / SO_FAR) * 100}% of the total. This is how much profit you need under each limit before you can ask for a payout.`,
        ],
        table: {
          columns: ['Best-day limit', 'Total profit needed', 'Still to earn'],
          rows: [50, 40, 30, 25, 15].map((pct) => {
            const more = Math.max(0, totalFor(pct) - SO_FAR);
            return [cell(`${pct}%`), cell(inr(totalFor(pct))), cell(more ? inr(more) : 'Nothing, you qualify')];
          }),
          note: 'To work it out yourself, divide your best day by the limit. This assumes no later day beats your best one.',
        },
      },
      {
        id: 'kinds',
        heading: 'Four rules that all get called "consistency"',
        items: [
          'Best day against total profit: checked when you ask for a payout. This is the most common kind.',
          'Best day against the target: used during the challenge. If one day counts for at most 40% of the target, you need at least three winning days to pass.',
          'Best trade: the same idea, but for a single trade, so one big option win can hold you back.',
          'Daily profit cap: profit above a set level in a day is not counted, or not allowed.',
        ],
      },
      {
        id: 'firms',
        heading: 'The rule at each firm',
        paragraphs: ['In the words of our checked records, read from each firm\'s own website. "None found" means we saw no such rule on the pages we read. It is not a promise that none exists.'],
        table: {
          columns: ['Firm', 'Accounts', 'Rule'],
          rows: consistencyRows(),
          note: 'If a firm is listed but one of its accounts is not, we found no such rule for that account. Rules change, and some firms apply different rules after you are funded. Ask support in writing before you buy.',
        },
      },
      {
        id: 'trade',
        heading: 'How to trade with a consistency rule',
        items: [
          'Find your daily ceiling first. With a 30% rule and a ₹50,000 profit goal, no day should make more than ₹15,000.',
          'Use the same position size every day. Doubling up on expiry day is the fastest way to break the rule.',
          'After a very good day, trade small. Your aim is to add ordinary days, not to repeat the big one.',
          'Do not take extra risk just to fix the ratio. A loss lowers your total profit, which makes the ratio worse.',
          'Check whether the count resets after each payout.',
        ],
      },
    ],
    faq: [
      { q: 'What is a 30% consistency rule?', a: `Your best day may make up no more than 30% of your total profit. If your best day made ${inr(BEST_DAY)}, you need a total profit of at least ${inr(totalFor(30))} before a payout.` },
      { q: 'Does breaking a consistency rule close my account?', a: 'Usually not. Most firms delay the payout until the ratio is back inside the limit. Read the terms, because a firm may treat repeated breaks or a risk limit more strictly.' },
      { q: 'Which prop firms have no consistency rule?', a: 'The table above shows the accounts where we found none. Check the funded account as well as the challenge, because some firms add the rule only after you pass.' },
      { q: 'Do losing days count in the consistency rule?', a: 'They lower your total profit, so your best day becomes a bigger share of it. A losing day can put you over the limit even if you did nothing else wrong.' },
    ],
    links: [
      { href: blogPath(GUIDE_SLUGS.payouts), label: 'How prop firm payouts work' },
      { href: blogPath(GUIDE_SLUGS.drawdown), label: 'Trailing and static drawdown explained' },
      { href: '/challenges#sizes', label: 'Filter every challenge we have checked' },
    ],
  };
}

// ---------------------------------------------------------------------------
// Instant funding or evaluation
// ---------------------------------------------------------------------------
const SIZE = 1000000;

/** Cheapest account of this size and type at a firm. Our 24-hour account is not comparable, so it is left out. */
function cheapest(firmId: number, stepType: ProgramStepType, size = SIZE): ChallengeRow | undefined {
  return feeRows.find(
    (r) =>
      r.program.firmId === firmId &&
      r.program.stepType === stepType &&
      r.program.accountCurrency === 'INR' &&
      r.size.accountSize === size &&
      r.program.id !== 'fundedwealth-flash',
  );
}

const times = (n: number) => `${n.toFixed(1)}×`;
const lossRoom = (r: ChallengeRow) => (r.size.accountSize * (r.program.maxLossPct ?? 0)) / 100;

export function buildInstantVsEvaluationGuide(): GuideDraft {
  const pairs = checkedFirms
    .flatMap((firm) => {
      const two = cheapest(firm.id, '2step');
      const instant = cheapest(firm.id, 'instant');
      return two && instant && two.program.maxLossPct && instant.program.maxLossPct ? [{ firm, two, one: cheapest(firm.id, '1step'), instant, ratio: instant.priceInr / two.priceInr }] : [];
    })
    .sort((a, b) => a.two.priceInr - b.two.priceInr);
  const ratios = pairs.map((p) => p.ratio);
  const ex = pairs[0];
  const name = rowFirm(ex.two)!.name;
  const attempts = Math.floor(ex.instant.priceInr / ex.two.priceInr);
  const per100 = (r: ChallengeRow) => `₹${((r.priceInr / lossRoom(r)) * 100).toFixed(0)}`;
  const usual = ratios.filter((r) => r > 1);
  const exceptions = pairs.filter((p) => p.ratio <= 1).map((p) => `${p.firm.name}${isOwnFirm(p.firm) ? ', our own firm,' : ''}`);
  const tighter = pairs.filter((p) => lossRoom(p.instant) < lossRoom(p.two)).length;
  const withTarget = pairs.filter((p) => !/none/i.test(formatTargets(p.instant.program))).length;
  return {
    slug: GUIDE_SLUGS.instant,
    title: 'Instant funding or evaluation: which costs less in India?',
    seoTitle: 'Instant Funding vs Evaluation: Real Cost in ₹',
    description: 'Instant funding skips the challenge but usually costs more and leaves less room to lose. Real ₹10 lakh fees compared, with the cost of failed attempts.',
    category: 'Comparison',
    emoji: '⚖️',
    tags: ['Instant funding', 'Fees', 'India'],
    published: DATE,
    checked: DATE,
    intro: [
      `For a ₹10 lakh account, instant funding costs ${times(Math.min(...usual))} to ${times(Math.max(...usual))} the price of a two-step challenge at ${usual.length} of the ${pairs.length} Indian-market firms where we could compare both.${exceptions.length ? ` The exception is ${exceptions.join(' and ')} where instant is cheaper.` : ''} At ${tighter} of the ${pairs.length}, instant also gives you less room to lose.`,
      'What you buy is time: there is no challenge to pass first. Whether that is worth it depends on how likely you are to pass one.',
    ],
    disclosure: SAME_FACTS_DISCLOSURE,
    sections: [
      {
        id: 'fees',
        heading: 'Fees for a ₹10 lakh account',
        table: {
          columns: ['Firm', 'Two-step', 'Instant', 'One-step'],
          rows: pairs.map((p) => [firmCell(p.firm), cell(inr(p.two.priceInr)), { text: inr(p.instant.priceInr), small: times(p.ratio) }, cell(p.one ? inr(p.one.priceInr) : '–')]),
          note: 'The cheapest plan of each type, at list price before sales and codes. The small figure is the instant fee as a multiple of the two-step fee. Lowest two-step fee first. FundedWealth Flash is left out, because it closes after 24 hours.',
        },
      },
      {
        id: 'room',
        heading: 'The hidden cost: less room to lose',
        paragraphs: [
          'The account size is the same, but the loss limit is not. A fairer price is what you pay for each ₹100 you are allowed to lose.',
        ],
        table: {
          columns: ['Firm', 'Two-step loss limit', 'Instant loss limit'],
          rows: pairs.map((p) => [firmCell(p.firm), { text: inr(lossRoom(p.two)), small: `${per100(p.two)} per ₹100` }, { text: inr(lossRoom(p.instant)), small: `${per100(p.instant)} per ₹100` }]),
          note: 'The small figure is the fee you pay for each ₹100 of allowed loss. The limit is that of the challenge, and some firms tighten it once you are funded. Several instant limits also trail your profit, which makes them smaller still in practice.',
        },
      },
      {
        id: 'attempts',
        heading: 'How many failed challenges does instant pay for?',
        paragraphs: [
          `Take ${name}, which has the lowest two-step fee in the table. A two-step costs ${inr(ex.two.priceInr)} and an instant account ${inr(ex.instant.priceInr)}. For the price of one instant account you could buy ${attempts} two-step challenges.`,
          `So on fees alone, instant is the better deal only if you expect to need ${attempts + 1} or more attempts to pass. If you expect that many, the honest answer is to buy neither yet. The trading that fails a challenge is likely to break an instant account too, because its limits are tighter.`,
        ],
      },
      {
        id: 'time',
        heading: 'What you get for the extra money',
        items: [
          `No challenge to pass. But ${withTarget} of these ${pairs.length} firms still want a set profit, usually 5%, before the first payout.`,
          'Less waiting. You skip the challenge days, but the first payout still takes a wait at most firms.',
          'A buffer in some cases. Where a firm keeps the first 3% of profit, you must earn ₹30,000 on a ₹10 lakh account before any of it can be withdrawn.',
          'Often a stricter best-day rule than on a challenge account.',
        ],
      },
      {
        id: 'choose',
        heading: 'Which one fits you',
        table: {
          columns: ['', 'Two-step evaluation', 'Instant funding'],
          rows: [
            [cell('Choose it if'), cell('You want the lowest fee and the most room'), cell('You have a steady record and small daily swings')],
            [cell('Avoid it if'), cell('You rush to hit targets'), cell('You have big winning and losing days')],
            [cell('Main risk'), cell('You pay again after each failure'), cell('A trailing limit closes the account after a good run')],
          ],
        },
      },
    ],
    faq: [
      { q: 'Is instant funding better than a challenge?', a: 'For most people, no. At most firms we compared, it costs more for the same size and allows a smaller loss. It suits traders who already have steady results and value the time saved.' },
      { q: 'Is instant funding real money?', a: 'Not necessarily. "Instant funding" means there is no challenge before you can earn a profit share. The account itself can still be a simulation, so read what the firm says about it.' },
      { q: 'Can I withdraw on the first day with instant funding?', a: 'Usually not. Most instant accounts we checked make you wait 7 to 14 days, and several also want a minimum profit or keep the first part of it.' },
      { q: 'What about one-step challenges?', a: 'They sit in between. You have one target to reach, and the loss limit is usually tighter than on a two-step. The fees table shows the price next to the other two.' },
    ],
    links: [
      { href: INSTANT_PATH, label: 'Instant funding firms and rules in full' },
      { href: blogPath(GUIDE_SLUGS.drawdown), label: 'Trailing and static drawdown explained' },
      { href: blogPath(GUIDE_SLUGS.consistency), label: 'Consistency rules, firm by firm' },
    ],
  };
}

// ---------------------------------------------------------------------------
// Payouts
// ---------------------------------------------------------------------------
const HELPLINE: SourceLink = { label: 'National Consumer Helpline', href: 'https://consumerhelpline.gov.in' };
const CYBERCRIME: SourceLink = { label: 'National Cyber Crime Reporting Portal', href: 'https://cybercrime.gov.in' };

/** The firm's two-step plan, or its one-step plan when it sells no two-step. */
function mainPlan(firmId: number): ChallengeRow {
  const rows = programsOf(firmId);
  return rows.find((r) => r.program.stepType === '2step') ?? rows.find((r) => r.program.stepType === '1step') ?? rows[0];
}

function feeBackText(row: ChallengeRow): string {
  const { refundableFee, refundTiming, notes } = row.program;
  if (refundableFee === null) return 'Not stated';
  if (!refundableFee) return 'No';
  const nth = notes?.map((n) => /Fee refunded with the (\w+) reward/.exec(n)?.[1]).find(Boolean);
  return `Yes, ${refundTiming ?? (nth ? `with the ${nth} payout` : 'with first payout')}`;
}

export function buildPayoutGuide(): GuideDraft {
  const profit = 50000;
  const buffer = SIZE * 0.03;
  return {
    slug: GUIDE_SLUGS.payouts,
    title: 'How prop firm payouts work, and why they get rejected',
    seoTitle: 'How Prop Firm Payouts Work and Why They Fail',
    description: 'When you can ask for a payout, what you receive in rupees, the rules that block one, and what to do if a prop firm in India refuses to pay.',
    category: 'Payouts',
    emoji: '💸',
    tags: ['Payouts', 'KYC', 'India'],
    published: DATE,
    checked: DATE,
    intro: [
      'A payout is your share of the profit on a funded account. It is not automatic. You ask for it, the firm checks your trades against its rules, and it pays your share if everything passes.',
      'The profit split gets the most attention, but the conditions decide whether you are paid at all. Read those first.',
    ],
    disclosure: SAME_FACTS_DISCLOSURE,
    sections: [
      {
        id: 'steps',
        heading: 'The five steps to a payout',
        items: [
          'Wait out the first period, which is often 10 to 14 days but can be longer.',
          'Meet the conditions: minimum profit, number of trading days and the best-day rule.',
          'Complete KYC in the same name as your bank account or UPI ID.',
          'Send the request. Ask first whether open positions must be closed.',
          'The firm reviews your trades, then pays or gives a reason for refusing.',
        ],
      },
      {
        id: 'sum',
        heading: 'What reaches you, in rupees',
        paragraphs: [`Say you made ${inr(profit)} on a ₹10 lakh account with an 80% split. The rules change the result a lot.`],
        table: {
          columns: ['Payout rule', 'Profit that counts', 'Your share'],
          rows: [
            [cell('No buffer'), cell(inr(profit)), cell(inr(profit * 0.8))],
            [cell('First 3% stays in the account'), cell(inr(profit - buffer)), cell(inr((profit - buffer) * 0.8))],
            [cell('Profit below the minimum, or best-day rule not met'), cell(inr(0)), cell('Nothing yet')],
          ],
          note: 'Before tax and payment charges. The second row assumes the split applies to the profit above the buffer.',
        },
      },
      {
        id: 'firms',
        heading: 'Payout terms at each firm',
        paragraphs: ['Terms for each firm\'s lowest-priced two-step plan, or its one-step plan if it has no two-step. Other plans at the same firm can differ.'],
        table: {
          columns: ['Firm', 'Plan', 'When you can ask', 'Split', 'Fee returned', 'Paid by'],
          rows: checkedFirms.map((f) => {
            const row = mainPlan(f.id);
            return [
              firmCell(f),
              cell(programName(row)),
              cell(row.program.payoutFrequency ?? 'Not stated'),
              cell(formatSplit(row.program)),
              cell(feeBackText(row)),
              cell(getIndiaFacts(f.id)?.paidBy ?? 'Not stated'),
            ];
          }),
          note: 'From each firm\'s own website. These are the published terms. We have not tested payouts at every firm.',
        },
      },
      {
        id: 'conditions',
        heading: 'Extra conditions at Indian-market firms',
        table: {
          columns: ['Firm', 'What you must also meet'],
          rows: checkedFirms.flatMap((f) => {
            const profile = getIndianFirmProfile(f.id);
            return profile ? [[firmCell(f), cell(profile.payoutConditions.join(' '))]] : [];
          }),
        },
      },
      {
        id: 'rejected',
        heading: 'Why a payout can be refused',
        paragraphs: ['These come from the kinds of rules firms publish. We have not found independently audited figures for how often any of them refuses.'],
        items: [
          'You crossed a loss limit, even for a moment, because open losses counted.',
          'Your best day or best trade made too much of the profit.',
          'You broke a trade rule: too much risk on one position, trading during news, or holding past the closing time.',
          'You used a method the firm bans, such as copying trades from another person or some kinds of automated trading.',
          'Your KYC name, bank account or UPI ID did not match.',
          'You asked too early, or for less than the minimum.',
        ],
      },
      {
        id: 'protect',
        heading: 'How to protect yourself before you ask',
        items: [
          'Save the rules page and your invoice as PDFs on the day you buy. Rules can change.',
          'Finish KYC early, not on the day you want the money.',
          'Download your trade history every week.',
          'Take the first payout as soon as you qualify, even if it is small. It tells you more than any review.',
          'Do not buy a bigger account until the first payout has reached your bank.',
        ],
      },
      {
        id: 'refused',
        heading: 'If the firm refuses to pay',
        paragraphs: [
          'Ask for the reason in writing, with the exact rule and the trades that broke it. Compare it with the copy of the rules you saved. Then write to the firm\'s grievance officer, if it names one.',
          'If that fails, you can take a consumer complaint to the National Consumer Helpline. If you think it was fraud, report it on the cyber crime portal quickly. Do not expect help from SEBI: it has warned that its complaint system is not available for disputes over virtual trading platforms.',
          'Never pay a "tax", "release fee" or "verification deposit" to receive a payout. Asking for money to release money is a common fraud pattern.',
        ],
        sources: [HELPLINE, CYBERCRIME, SEBI_SOURCE],
      },
    ],
    faq: [
      { q: 'How long does a prop firm payout take?', a: 'There are two waits. First you must qualify, often after 10 to 14 days. Then the firm reviews and pays, which can take from a day to several working days. Ask for the second figure in writing.' },
      { q: 'What is a good profit split?', a: 'Most firms we checked start at 80%. Several go up to 90% or more, sometimes only with a paid add-on. An 80% split with simple conditions can pay you more than 90% with a strict best-day rule.' },
      { q: 'Do I pay tax on a prop firm payout in India?', a: 'Treat payouts as income you may have to report, and keep every invoice and bank entry. How they are taxed depends on your case, so ask a chartered accountant.' },
      { q: 'Can a prop firm take back my profit?', a: 'Some terms let a firm remove profit made by breaking a rule. Look for that clause before you buy, and check whether the firm must tell you which trades it removed.' },
      { q: 'Do I get my challenge fee back?', a: 'Only at some firms. Several return it with a later payout, such as the third, and not with the first. The table above shows what each firm says.' },
    ],
    links: [
      { href: UPI_PATH, label: 'Firms that accept and pay by UPI' },
      { href: blogPath(GUIDE_SLUGS.consistency), label: 'Consistency rules, firm by firm' },
      { href: blogPath(GUIDE_SLUGS.legal), label: 'Is prop firm trading legal in India?' },
    ],
  };
}
