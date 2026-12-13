import { useState } from 'react';
import { Link } from 'wouter';
import { firms, type Firm } from '../data/firms';
import { FirmLogo } from './FirmLogo';
import { getFirmPath, hasListedPromoCode } from '../lib/firmService';
import { PlatformIcon } from './PlatformIcon';
import { isPromotionPaused } from '../lib/rbiAlert';
import { trackCopy } from '../lib/track';

const TOP_FOREX = firms.filter((firm) => firm.market === 'forex').slice(0, 5);
const TOP_FUTURES = firms.filter((firm) => firm.market === 'futures').slice(0, 5);
const TOP_INDIA = firms.filter((firm) => firm.market === 'india').slice(0, 9);
const TOP_CRYPTO = firms.filter((firm) => firm.market === 'crypto').slice(0, 5);

type ListingTab = 'forex' | 'futures' | 'india' | 'crypto';

const LISTING_TABS: { id: ListingTab; label: string; icon: string; list: Firm[] }[] = [
  { id: 'forex', label: 'Forex Listings', icon: '💱', list: TOP_FOREX },
  { id: 'futures', label: 'Futures Listings', icon: '📈', list: TOP_FUTURES },
  { id: 'india', label: 'Indian Market Listings', icon: '₹', list: TOP_INDIA },
  { id: 'crypto', label: 'Crypto Listings', icon: '₿', list: TOP_CRYPTO },
];

const MARKET_LABEL: Record<Firm['market'], string> = {
  forex: 'Forex',
  futures: 'Futures',
  crypto: 'Crypto',
  india: 'Indian Market',
};

const CHALLENGE_LABEL: Record<Firm['ctype'], string> = {
  '1step': '1-Step',
  '2step': '2-Step',
  instant: 'Instant',
  '24h': '24-Hour',
};

function yearsLabel(founded: number): string {
  const years = new Date().getFullYear() - founded;
  if (!founded) return '—';
  if (years <= 0) return 'New';
  return years >= 10 ? '10+ years' : `${years} year${years === 1 ? '' : 's'}`;
}

function PromoPill({ firm }: { firm: Firm }) {
  const [copied, setCopied] = useState(false);
  if (!hasListedPromoCode(firm)) {
    return (
      <Link className="pfl-promo pfl-promo-plain" href={getFirmPath(firm)}>
        <span className="pfl-promo-top">{isPromotionPaused(firm) ? 'View profile' : 'View offer'}</span>
      </Link>
    );
  }
  const copy = () => {
    navigator.clipboard.writeText(firm.code).catch(() => {});
    trackCopy(firm, firm.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button className="pfl-promo" onClick={copy} title={`Copy code ${firm.code}`}>
      <span className="pfl-promo-top">{copied ? 'Copied ✓' : 'Copy code'}</span>
      <span className="pfl-promo-code">{firm.code}</span>
    </button>
  );
}

function TopFirmRow({ firm, rank }: { firm: Firm; rank: number }) {
  const tier = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : '';
  const highlights = firm.tags.slice(0, 3);
  const more = firm.tags.length - highlights.length;
  const platforms = firm.platforms.slice(0, 4);
  return (
    <div className={`pfl-row ${tier}`}>
      <div className="pfl-rank">{rank}</div>
      <div className="pfl-firm">
        <FirmLogo name={firm.name} abbr={firm.logo} color={firm.color} size={48} radius={12} firmId={firm.id} />
        <div className="pfl-firm-text">
          <Link className="pfl-name" href={getFirmPath(firm)}>{firm.name}</Link>
          <div className="pfl-sub">{MARKET_LABEL[firm.market]} · {CHALLENGE_LABEL[firm.ctype]}</div>
        </div>
      </div>
      <div className="pfl-price">
        <div className="pfl-strong">{firm.inrPrice > 0 ? `₹${firm.inrPrice.toLocaleString('en-IN')}` : firm.price === 0 ? 'Free' : `$${firm.price}`}</div>
        <div className="pfl-muted">{firm.inrPrice > 0 && firm.price > 0 ? `$${firm.price} · ` : ''}from</div>
      </div>
      <div className="pfl-split">
        <div className="pfl-strong">{firm.split}%</div>
        <div className="pfl-muted">payout {firm.payoutDays}d</div>
      </div>
      <div className="pfl-years">{yearsLabel(firm.founded)}</div>
      <div className="pfl-assets">
        {highlights.join(', ')}{more > 0 && <span className="pfl-more"> +{more}</span>}
      </div>
      <div className="pfl-platforms">
        {platforms.map((p) => (
          <PlatformIcon key={p} p={p} className="pfl-plat" />
        ))}
        {firm.platforms.length > platforms.length && <span className="pfl-plat pfl-plat-more">+{firm.platforms.length - platforms.length}</span>}
      </div>
      <div className="pfl-alloc">{firm.maxAllocation}</div>
      <div className="pfl-promo-cell"><PromoPill firm={firm} /></div>
      <Link className="pfl-go" href={getFirmPath(firm)} aria-label={`Open ${firm.name} profile`}>→</Link>
    </div>
  );
}

export function TopFirmsPreview() {
  const [tab, setTab] = useState<ListingTab>('forex');
  const list = LISTING_TABS.find((t) => t.id === tab)!.list;

  return (
    <section className="dual-sec" id="topFirmsSec">
      <div className="dual-header">
        <h2>Best-Selling <span className="grad">Prop Partner Firms</span></h2>
        <p className="dual-sub">Explore our partner firms, sorted by their Best Sellers ranking on Prop Firm Market.</p>
        <Link className="pf-home-directory-link" href="/firms">View all firms →</Link>
      </div>

      <div className="rf-tabs">
        {LISTING_TABS.map((t) => (
          <button
            key={t.id}
            className={`rf-tab ${tab === t.id ? `active ${t.id}` : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.id === 'india' && <span className="rf-glow-dot" aria-hidden="true" />}
            {t.icon} {t.label} <span className="rf-tab-cnt">{t.list.length}</span>
          </button>
        ))}
      </div>

      <div className="pfl-table">
        <div className="pfl-head">
          <div>#</div>
          <div>Firm</div>
          <div>Price</div>
          <div>Split / payout</div>
          <div>Years</div>
          <div>Highlights</div>
          <div>Platforms</div>
          <div>Max allocation</div>
          <div>Promo</div>
          <div>Actions</div>
        </div>
        {list.map((f, i) => (
          <TopFirmRow key={f.id} firm={f} rank={i + 1} />
        ))}
      </div>
    </section>
  );
}
