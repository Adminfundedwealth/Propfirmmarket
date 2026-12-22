/** Guide: prop firms without a consistency rule. See blogGuides.ts for the editing rules. */
import { STEP_LABELS, type ChallengeProgram } from './challengeData';
import { GUIDE_SLUGS, blogPath, cell, feeRows, firmCell, inr, type GuideDraft } from './blogGuideKit';
import { checkedFirms, list, programsOf } from './blogGuidesLimits';

const DATE = '2026-12-22';

export type ConsistencyKind = 'none' | 'cap' | 'part' | 'rule';

const DAILY_CAP = /daily profit (is )?capped|daily profit cap|profit above .* in one day/i;
const SCALE_ONLY = /only to scale|needed to scale/i;
const FUNDED_ONLY = /funded stage only|^once funded|^none in evaluation/i;
const CHALLENGE_ONLY = /of the target$|in phase 2$|in the challenge phase$/i;
const PAYOUT_OPTION = /^On Demand .* cycle:/i;
const PAYOUT_NOTE = /best day no more than|best day may be no more than/i;

/** The daily profit cap in a program's notes, if any. */
export const dailyCapNote = (p: ChallengeProgram) => (p.notes ?? []).find((t) => DAILY_CAP.test(t)) ?? null;

/**
 * How a program's consistency rule works:
 * none = no rule found; cap = no best-day rule, but daily profit is capped once funded;
 * part = a rule that applies only in the challenge, only once funded or only to scale; rule = a rule on payouts.
 */
export function consistencyKind(p: ChallengeProgram): ConsistencyKind {
  const rule = p.consistencyRule?.trim() ?? '';
  const payoutNote = (p.notes ?? []).some((t) => PAYOUT_NOTE.test(t));
  if (!rule) {
    if (payoutNote) return 'rule';
    return dailyCapNote(p) ? 'cap' : 'none';
  }
  if (SCALE_ONLY.test(rule) || FUNDED_ONLY.test(rule) || PAYOUT_OPTION.test(rule)) return 'part';
  if (CHALLENGE_ONLY.test(rule) && !payoutNote) return 'part';
  return 'rule';
}

/** When a part-time rule applies, in a few words. */
export function partWhen(p: ChallengeProgram): string {
  const rule = p.consistencyRule ?? '';
  if (SCALE_ONLY.test(rule)) return 'Only to scale up';
  if (FUNDED_ONLY.test(rule)) return 'Only once funded';
  if (PAYOUT_OPTION.test(rule)) return 'Only on one payout option';
  return 'Only towards the profit target';
}

const lowestFee = (p: ChallengeProgram) => Math.min(...feeRows.filter((r) => r.program.id === p.id).map((r) => r.priceInr));
const unique = <T,>(xs: T[]) => [...new Set(xs)];

export function noConsistencyRows() {
  return checkedFirms.flatMap((firm) => {
    const none = programsOf(firm.id).filter((p) => consistencyKind(p) === 'none');
    if (!none.length) return [];
    const fees = none.map(lowestFee).filter(Number.isFinite);
    return [{ firm, programs: none, types: unique(none.map((p) => STEP_LABELS[p.stepType])), from: fees.length ? Math.min(...fees) : null }];
  });
}

export function buildNoConsistencyGuide(): GuideDraft {
  const firmsChecked = checkedFirms.filter((f) => programsOf(f.id).length);
  const n = firmsChecked.length;
  const all = firmsChecked.flatMap((f) => programsOf(f.id));
  const rows = noConsistencyRows();
  const noneCount = rows.reduce((s, r) => s + r.programs.length, 0);
  const instant = all.filter((p) => p.stepType === 'instant');
  const instantNone = instant.filter((p) => consistencyKind(p) === 'none');
  const challenge = all.filter((p) => p.stepType !== 'instant');
  const challengeNone = challenge.filter((p) => consistencyKind(p) === 'none');
  const caps = firmsChecked.flatMap((firm) => {
    const progs = programsOf(firm.id).filter((p) => consistencyKind(p) === 'cap');
    const note = progs.map(dailyCapNote).find(Boolean);
    return progs.length && note ? [{ firm, progs, note }] : [];
  });
  const parts = firmsChecked.flatMap((firm) => programsOf(firm.id).filter((p) => consistencyKind(p) === 'part').map((p) => ({ firm, p })));
  const cheapest = rows.filter((r) => r.from !== null).sort((a, b) => a.from! - b.from!)[0];
  const indian = rows.filter((r) => programsOf(r.firm.id).some((p) => p.accountCurrency === 'INR'));
  return {
    slug: GUIDE_SLUGS.noConsistency,
    title: 'Prop firms without a consistency rule, checked firm by firm',
    seoTitle: 'Prop Firms Without a Consistency Rule (2026)',
    description: `${rows.length} of the ${n} prop firms we checked sell at least one account with no consistency rule. See which accounts, their lowest fee in rupees and the catches.`,
    category: 'Comparison',
    emoji: '🆓',
    tags: ['Consistency rule', 'Rules', 'Payouts'],
    published: DATE,
    checked: DATE,
    intro: [
      `${rows.length} of the ${n} prop firms we checked sell at least one account with no consistency rule, ${noneCount} accounts in all. On these, as far as we could find, one big day can count for most of your profit and you can still be paid.`,
      `Most of them are challenge accounts. ${challengeNone.length} of ${challenge.length} challenge accounts have no rule we could find, against ${instantNone.length} of ${instant.length} instant funding accounts. If you want no rule, buy a challenge.`,
    ],
    sections: [
      {
        id: 'firms',
        heading: 'Accounts with no consistency rule',
        paragraphs: [
          cheapest
            ? `The lowest fee in the table is ${inr(cheapest.from!)}, at ${cheapest.firm.name}.${indian.length ? ` Among firms with accounts priced in rupees, look at ${list(indian.map((r) => r.firm.name))}.` : ''}`
            : '',
        ].filter(Boolean),
        table: {
          columns: ['Firm', 'Accounts with no rule', 'Type', 'Lowest fee'],
          rows: rows.map((r) => [firmCell(r.firm), cell(r.programs.map((p) => p.program).join(', ')), cell(r.types.join(', ')), cell(r.from !== null ? `from ${inr(r.from)}` : '–')]),
          note: 'From each firm\'s own website, for accounts sold to traders in India. "No rule" means we found no best-day or best-trade rule on the pages we read, in the challenge or once funded. It is not a promise that none exists. Fees are list prices before codes, in rupees; fees set in dollars, euros or pounds are converted at the rates on our fees pages.',
        },
      },
      {
        id: 'caps',
        heading: 'No best-day rule, but a daily profit cap',
        paragraphs: [
          caps.length
            ? `${list(caps.map((c) => c.firm.name))} have no best-day rule on the accounts below, but cap how much you may make in a day once funded. The effect is close to a consistency rule: a very big day is cut down.`
            : 'Some firms have no best-day rule but cap daily profit once you are funded, which has much the same effect.',
        ],
        table: caps.length
          ? {
              columns: ['Firm', 'Accounts', 'Cap'],
              rows: caps.map((c) => [firmCell(c.firm), cell(c.progs.map((p) => p.program).join(', ')), cell(c.note)]),
            }
          : undefined,
      },
      {
        id: 'part',
        heading: 'Rules that apply only part of the time',
        paragraphs: [
          'These accounts have a rule, but not on every payout. A rule that counts only towards the profit target stops counting once you are paid from a funded account. One that applies only once funded is the reverse, so passing the challenge tells you nothing about it. A rule tied to one payout option can be avoided by choosing another.',
        ],
        table: parts.length
          ? {
              columns: ['Firm', 'Account', 'When', 'Rule'],
              rows: parts.map(({ firm, p }) => [firmCell(firm), cell(p.program), cell(partWhen(p)), cell(p.consistencyRule ?? '')]),
            }
          : undefined,
      },
      {
        id: 'why',
        heading: 'Why instant accounts usually have one',
        paragraphs: [
          'An instant account pays from the first day, so the firm has no challenge to show that you trade steadily. A best-day rule does that job instead: one lucky day is not enough to be paid.',
          'Challenge accounts test you first, so firms add the rule less often. Some add it only after you pass, which is why the funded rules matter as much as the challenge rules.',
        ],
      },
      {
        id: 'before',
        heading: 'Check these before you pay',
        items: [
          'The funded account rules, not only the challenge rules. Many firms keep the two on separate pages.',
          'The help centre as well as the pricing page. A rule left off the pricing page still applies.',
          'Whether a daily profit cap or a best-trade rule replaces the best-day rule.',
          'Whether a risk-per-trade limit applies, which has a similar effect on big days.',
          'Ask support in writing, and keep the reply.',
        ],
      },
    ],
    faq: [
      { q: 'Which prop firms have no consistency rule?', a: `${rows.length} of the ${n} firms we checked sell at least one account with none: ${list(rows.map((r) => r.firm.name))}. The table shows which accounts.` },
      { q: 'Do instant funding accounts have a consistency rule?', a: `Usually. Only ${instantNone.length} of the ${instant.length} instant accounts we checked had no rule we could find.` },
      { q: 'Is a prop firm with no consistency rule better?', a: 'It is easier to be paid after one big day. But check the loss limits and the fee too, because a firm can drop the rule and make up for it with a tighter loss limit or a daily profit cap.' },
      { q: 'Can a firm add a consistency rule later?', a: 'Yes. Firms change rules often, sometimes only for accounts bought after a set date. Keep a copy of the rules on the day you buy.' },
    ],
    links: [
      { href: blogPath(GUIDE_SLUGS.consistency), label: 'Consistency rules, firm by firm' },
      { href: blogPath(GUIDE_SLUGS.instant), label: 'Instant funding or evaluation: real cost compared' },
      { href: '/challenges#sizes', label: 'Filter every challenge we have checked' },
    ],
  };
}
