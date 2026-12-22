/** Types and helpers shared by the blog guides. Pure module. */
import type { Firm } from '../data/firms';
import type { SourceLink } from '../data/indianFirmProfiles';
import { formatMoney, toRows, type ChallengeRow, type FaqItem } from './challengeData';
import { describeRow } from './cheapestPage';
import { getFirmPath } from './firmService';
import type { GuideCell, GuideSection } from './guidePages';

export interface BlogGuide {
  slug: string;
  path: string;
  /** Headline and h1. */
  title: string;
  /** Title tag, without the site name. */
  seoTitle: string;
  description: string;
  category: 'Guide' | 'Beginner' | 'Strategy' | 'Comparison' | 'Payouts';
  emoji: string;
  tags: string[];
  /** ISO dates. */
  published: string;
  checked: string;
  readTime: number;
  intro: string[];
  disclosure?: string;
  sections: GuideSection[];
  faq: FaqItem[];
  links: SourceLink[];
}

export type GuideDraft = Omit<BlogGuide, 'readTime' | 'path'>;

export const GUIDE_SLUGS = {
  legal: 'is-prop-firm-trading-legal-in-india',
  what: 'what-is-a-prop-firm',
  funded: 'funded-account-meaning',
  drawdown: 'trailing-vs-static-drawdown',
  consistency: 'prop-firm-consistency-rules',
  instant: 'instant-funding-vs-evaluation',
  payouts: 'how-prop-firm-payouts-work',
  steps: 'one-step-vs-two-step-prop-firm-challenge',
  daily: 'prop-firm-daily-loss-limit',
  split: 'prop-firm-profit-split',
  news: 'prop-firm-news-trading-weekend-holding',
  refund: 'prop-firm-fee-refund',
  platforms: 'prop-firm-trading-platforms',
  leverage: 'prop-firm-leverage',
  days: 'prop-firm-minimum-trading-days',
  noConsistency: 'prop-firms-without-consistency-rule',
} as const;

export const blogPath = (slug: string) => `/blog/${slug}`;

export const cell = (text: string): GuideCell => ({ text });
export const inr = (n: number) => formatMoney(n, 'INR');

/** Every checked account size, lowest fee first. */
export const feeRows: ChallengeRow[] = toRows().sort((a, b) => a.priceInr - b.priceInr || b.accountSizeUsd - a.accountSizeUsd);

export function firmCell(firm: Firm): GuideCell {
  return { text: firm.name, href: getFirmPath(firm) };
}

/** A fee in words. */
export const named = (row: ChallengeRow): string => describeRow(row);

/** Program name without an account size range such as "($2.5K–$25K)". */
export const programName = (row: ChallengeRow) => row.program.program.replace(/ \([$₹][^)]*\)/, '');
