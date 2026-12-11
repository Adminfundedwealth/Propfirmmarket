import { useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import {
  ArrowRight,
  BadgeIndianRupee,
  Calculator,
  CreditCard,
  Globe2,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Firm } from '@/data/firms';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EcosystemBar } from '@/components/EcosystemBar';
import { PublicSiteHeader } from '@/components/PublicSiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PageMetadata } from '@/components/PageMetadata';
import { HomeSchema } from '@/components/SchemaMarkup';
import { SmartAiFinder } from '@/components/SmartAiFinder';
import { AiAssistant } from '@/components/AiAssistant';
import { CopyCodeButton, FirmMark } from '@/components/home/CopyCodeButton';
import {
  CHALLENGE_LABELS,
  MARKET_LABELS,
  acceptsUpi,
  dealFirms,
  findFirm,
  formatInr,
  formatUsd,
  hasInrPrice,
  homeStats,
  indiaFirms,
  paymentLabels,
  sortFirms,
  type SortKey,
} from '@/components/home/homeData';
import { getFirmPath, hasListedPromoCode } from '@/lib/firmService';
import { createComparisonUrl } from '@/lib/comparisonSelection';
import { analytics } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const TABLE_ROWS = 10;

function Section({ id, eyebrow, title, intro, children, action }: {
  id: string;
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mx-auto w-full max-w-6xl px-5 py-14 md:py-20">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-primary">{eyebrow}</p>
          <h2 id={`${id}-title`} className="text-2xl font-bold text-foreground md:text-3xl">{title}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{intro}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Price({ firm }: { firm: Firm }) {
  if (!hasInrPrice(firm)) return <span className="text-muted-foreground">See firm site</span>;
  return (
    <span className="flex flex-col leading-tight">
      <span className="font-semibold text-foreground">{formatInr(firm.inrPrice)}</span>
      <span className="text-xs text-muted-foreground">{formatUsd(firm.price)}</span>
    </span>
  );
}

/* 1. Hero: one search box, two actions, honest counts. */
function Hero({ onOpenFinder }: { onOpenFinder: () => void }) {
  const [, navigate] = useLocation();
  const [query, setQuery] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    analytics.track('firm_search', { query_length: q.length, source_section: 'home_hero' });
    navigate(q ? `/firms?q=${encodeURIComponent(q)}` : '/firms');
  }

  return (
    <section className="relative overflow-hidden border-b border-border">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,232,123,0.14),transparent_60%)]" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-5 pb-16 pt-14 text-center md:pb-20 md:pt-20">
        <Badge variant="secondary" className="mb-5 gap-1.5 border border-border px-3 py-1 text-xs">
          <BadgeIndianRupee className="size-3.5 text-primary" aria-hidden /> Built for traders in India
        </Badge>
        <h1 className="max-w-3xl text-4xl font-bold leading-[1.1] text-foreground md:text-6xl">
          Compare prop firms that <span className="text-primary">accept Indian traders</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
          Prices in rupees, payment methods including UPI, profit splits and challenge rules for {homeStats.firms} firms, side by side.
        </p>

        <form onSubmit={submit} role="search" className="mt-8 flex w-full max-w-xl flex-col gap-2 sm:flex-row">
          <label htmlFor="home-search" className="sr-only">Search prop firms</label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="home-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a firm, market or platform (e.g. FTMO, futures, MT5)"
              className="h-12 rounded-lg border border-input bg-card pl-10 text-sm text-foreground placeholder:text-muted-foreground"
            />
          </div>
          <Button type="submit" size="lg" className="h-12 rounded-lg font-semibold hover:bg-primary/90">
            Search firms
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={onOpenFinder} className="rounded-full text-foreground hover:bg-accent">
            <Sparkles className="text-primary" aria-hidden /> Find my firm in 60 seconds
          </Button>
          <Button variant="ghost" size="sm" asChild className="rounded-full text-muted-foreground hover:text-foreground">
            <Link href="/compare">Compare challenges <ArrowRight aria-hidden /></Link>
          </Button>
        </div>

        <dl className="mt-10 grid w-full max-w-2xl grid-cols-3 divide-x divide-border rounded-xl border border-border bg-card/60">
          {[
            { label: 'Firms listed', value: homeStats.firms },
            { label: 'Discount codes', value: homeStats.codes },
            { label: 'Accept UPI', value: homeStats.upi },
          ].map((stat) => (
            <div key={stat.label} className="px-3 py-4">
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-foreground">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* 2. The main table: India-relevant columns, sortable, filterable. */
function FirmTable() {
  const [sort, setSort] = useState<SortKey>('price');
  const [market, setMarket] = useState<'all' | Firm['market']>('all');
  const [upiOnly, setUpiOnly] = useState(false);

  const filtered = useMemo(
    () => indiaFirms.filter((firm) => (market === 'all' || firm.market === market) && (!upiOnly || acceptsUpi(firm))),
    [market, upiOnly],
  );
  const rows = useMemo(() => sortFirms(filtered, sort).slice(0, TABLE_ROWS), [filtered, sort]);

  return (
    <Section
      id="firms"
      eyebrow="Firm table"
      title="Prop firms open to Indian traders"
      intro="Sort by what matters to you. Prices and rules change often, so confirm the final price on the firm's site before you buy."
      action={(
        <Button variant="outline" asChild className="self-start text-foreground hover:bg-accent md:self-auto">
          <Link href="/firms">See all {homeStats.firms} firms <ArrowRight aria-hidden /></Link>
        </Button>
      )}
    >
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={sort} onValueChange={(value) => setSort(value as SortKey)}>
          <TabsList className="h-auto flex-wrap rounded-lg border border-border bg-card p-1">
            <TabsTrigger value="price" className="rounded-md px-3 py-1.5 text-sm text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Lowest price</TabsTrigger>
            <TabsTrigger value="split" className="rounded-md px-3 py-1.5 text-sm text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Highest profit split</TabsTrigger>
            <TabsTrigger value="payout" className="rounded-md px-3 py-1.5 text-sm text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Fastest payout</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter firms">
          {(['all', 'forex', 'futures', 'crypto'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={market === value}
              onClick={() => setMarket(value)}
              className={cn(
                'min-h-9 rounded-full border px-3.5 text-sm transition-colors',
                market === value ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground',
              )}
            >
              {value === 'all' ? 'All markets' : MARKET_LABELS[value]}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={upiOnly}
            onClick={() => setUpiOnly((on) => !on)}
            className={cn(
              'min-h-9 rounded-full border px-3.5 text-sm transition-colors',
              upiOnly ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground',
            )}
          >
            Pays with UPI
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card/70">
        <Table className="min-w-[860px]">
          <TableHeader>
            <TableRow className="border-b border-border hover:bg-transparent">
              <TableHead className="w-10 pl-4 text-xs">#</TableHead>
              <TableHead className="text-xs">Firm</TableHead>
              <TableHead className="text-xs">Challenge</TableHead>
              <TableHead className="text-xs">Price</TableHead>
              <TableHead className="text-xs">Profit split</TableHead>
              <TableHead className="text-xs">Payout every</TableHead>
              <TableHead className="text-xs">Pay with</TableHead>
              <TableHead className="pr-4 text-xs">Discount code</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((firm, index) => (
              <TableRow key={firm.id} className="border-b border-border hover:bg-accent/60">
                <TableCell className="pl-4 text-muted-foreground">{index + 1}</TableCell>
                <TableCell>
                  <Link href={getFirmPath(firm)} className="flex items-center gap-3 font-semibold text-foreground hover:text-primary">
                    <FirmMark firm={firm} size="sm" />
                    <span className="flex flex-col leading-tight">
                      {firm.name}
                      <span className="text-xs font-normal text-muted-foreground">{MARKET_LABELS[firm.market]}</span>
                    </span>
                  </Link>
                </TableCell>
                <TableCell className="text-foreground">{CHALLENGE_LABELS[firm.ctype]}</TableCell>
                <TableCell><Price firm={firm} /></TableCell>
                <TableCell className="font-semibold text-foreground">{firm.split}%</TableCell>
                <TableCell className="text-foreground">{firm.payoutDays} {firm.payoutDays === 1 ? 'day' : 'days'}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {paymentLabels(firm).slice(0, 3).map((label) => (
                      <span
                        key={label}
                        className={cn(
                          'rounded border px-1.5 py-0.5 text-[11px]',
                          label === 'UPI' ? 'border-primary/40 text-primary' : 'border-border text-muted-foreground',
                        )}
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="pr-4">
                  {hasListedPromoCode(firm) ? <CopyCodeButton firm={firm} source="home_table" /> : <span className="text-muted-foreground">None</span>}
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                  No firms match these filters. Try another market or turn off "Pays with UPI".
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Showing {rows.length} of {filtered.length} matching firms. Rupee prices are the firm's listed price converted to INR; your bank may add charges.
      </p>
    </Section>
  );
}

/* 3. Discount codes: the action most visitors came for. */
function Deals() {
  const deals = dealFirms.slice(0, 6);
  return (
    <Section
      id="deals"
      eyebrow="Discount codes"
      title="Cheaper challenges with these codes"
      intro="Copy a code and enter it at the firm's checkout. We may earn a commission when you buy through our links; it never changes the price you pay."
      action={(
        <Button variant="outline" asChild className="self-start text-foreground hover:bg-accent md:self-auto">
          <Link href="/firms">All codes <ArrowRight aria-hidden /></Link>
        </Button>
      )}
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {deals.map((firm) => (
          <li key={firm.id} className="flex flex-col rounded-xl border border-border bg-card/70 p-5 transition-colors hover:border-primary/40">
            <div className="flex items-center gap-3">
              <FirmMark firm={firm} />
              <div className="min-w-0">
                <Link href={getFirmPath(firm)} className="block truncate font-semibold text-foreground hover:text-primary">{firm.name}</Link>
                <p className="text-xs text-muted-foreground">{MARKET_LABELS[firm.market]} · {CHALLENGE_LABELS[firm.ctype]}</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">From</dt>
                <dd className="mt-0.5"><Price firm={firm} /></dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Profit split</dt>
                <dd className="mt-0.5 font-semibold text-foreground">{firm.split}%</dd>
              </div>
            </dl>
            <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-4">
              <CopyCodeButton firm={firm} source="home_deals" />
              <Link href={getFirmPath(firm)} className="text-sm font-medium text-muted-foreground hover:text-primary">
                Details
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* 4. Ready-made comparisons, each one click from the full rules table. */
const COMPARISONS: Array<[number, number]> = [
  [1, 4], // FTMO vs Funded Next
  [11, 3], // FundingPips vs The 5%ers
  [5, 6], // Apex Trader vs TopStep
];

function CompareTeaser() {
  const pairs = COMPARISONS
    .map(([a, b]) => [findFirm(a), findFirm(b)] as const)
    .filter((pair): pair is readonly [Firm, Firm] => Boolean(pair[0] && pair[1]));

  return (
    <Section
      id="compare"
      eyebrow="Compare"
      title="Popular head-to-head comparisons"
      intro="Profit targets, drawdown limits, news and weekend rules, and fees, side by side."
      action={(
        <Button variant="outline" asChild className="self-start text-foreground hover:bg-accent md:self-auto">
          <Link href="/challenges">Build your own <ArrowRight aria-hidden /></Link>
        </Button>
      )}
    >
      <ul className="grid gap-4 md:grid-cols-3">
        {pairs.map(([left, right]) => {
          const href = createComparisonUrl([`firm-${left.id}-challenge-rules`, `firm-${right.id}-challenge-rules`]);
          return (
            <li key={`${left.id}-${right.id}`} className="rounded-xl border border-border bg-card/70 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-foreground"><FirmMark firm={left} size="sm" />{left.name}</span>
                <span className="text-xs font-bold text-muted-foreground">VS</span>
                <span className="flex items-center gap-2 font-semibold text-foreground">{right.name}<FirmMark firm={right} size="sm" /></span>
              </div>
              <table className="mt-4 w-full text-sm">
                <caption className="sr-only">{left.name} compared with {right.name}</caption>
                <tbody>
                  {[
                    { label: 'Price', a: hasInrPrice(left) ? formatInr(left.inrPrice) : 'See site', b: hasInrPrice(right) ? formatInr(right.inrPrice) : 'See site' },
                    { label: 'Split', a: `${left.split}%`, b: `${right.split}%` },
                    { label: 'Payout', a: `${left.payoutDays}d`, b: `${right.payoutDays}d` },
                  ].map((row) => (
                    <tr key={row.label} className="border-t border-border">
                      <td className="py-2 text-left font-medium text-foreground">{row.a}</td>
                      <th scope="row" className="py-2 text-center text-xs font-normal text-muted-foreground">{row.label}</th>
                      <td className="py-2 text-right font-medium text-foreground">{row.b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <a
                href={href}
                onClick={() => analytics.track('compare_opened', { source_section: 'home_compare', firm_ids: `${left.id},${right.id}` })}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                Compare full rules <ArrowRight className="size-4" aria-hidden />
              </a>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/* 5. Why trust the list, and where the tools live now. */
const CHECKS = [
  { icon: Globe2, title: 'Open to India', text: 'Firms we know to be closed to Indian residents are left out of this list.' },
  { icon: BadgeIndianRupee, title: 'Prices in rupees', text: 'Every listed price is shown in INR next to the dollar price.' },
  { icon: CreditCard, title: 'How you can pay', text: 'UPI, Paytm, cards, bank transfer and crypto, as each firm accepts them.' },
  { icon: Scale, title: 'Rules side by side', text: 'Profit targets, drawdown, news and weekend rules for each challenge.' },
];

function HowWeList({ onOpenFinder }: { onOpenFinder: () => void }) {
  return (
    <Section
      id="how-we-list"
      eyebrow="How we list firms"
      title="What you get for every firm"
      intro="We are an independent comparison site, not a prop firm or broker. Our income comes from commissions when you buy through our links."
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CHECKS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-xl border border-border bg-card/70 p-5">
            <Icon className="size-5 text-primary" aria-hidden />
            <h3 className="mt-3 font-semibold text-foreground">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col gap-4 rounded-xl border border-border bg-gradient-to-br from-primary/10 to-transparent p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <div>
            <h3 className="font-semibold text-foreground">Free tools before you pay for a challenge</h3>
            <p className="mt-1 text-sm text-muted-foreground">Check your risk and strategy against the challenge rules, and find which firm fits your style.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild className="text-foreground hover:bg-accent">
            <Link href="/tools"><Calculator aria-hidden /> Check my challenge plan</Link>
          </Button>
          <Button onClick={onOpenFinder} className="font-semibold hover:bg-primary/90">
            <Sparkles aria-hidden /> Firm finder
          </Button>
        </div>
      </div>
    </Section>
  );
}

export function HomePage() {
  const [finderOpen, setFinderOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  return (
    <div className="pfm-ui min-h-screen bg-background text-foreground">
      <PageMetadata
        title="PropFirmMarket | Compare Prop Firms for Indian Traders"
        description={`Compare ${homeStats.firms} prop firms open to Indian traders: prices in rupees, UPI and other payment methods, profit splits, payout speed, rules and discount codes.`}
        url="https://propfirmmarket.in/"
      />
      <HomeSchema />
      <EcosystemBar />
      <PublicSiteHeader />
      <main>
        <Hero onOpenFinder={() => setFinderOpen(true)} />
        <FirmTable />
        <Deals />
        <CompareTeaser />
        <HowWeList onOpenFinder={() => setFinderOpen(true)} />
      </main>
      <SiteFooter />
      <SmartAiFinder isOpen={finderOpen} onClose={() => setFinderOpen(false)} />
      <AiAssistant isOpen={assistantOpen} onClose={() => setAssistantOpen(false)} onOpen={() => setAssistantOpen(true)} />
    </div>
  );
}
