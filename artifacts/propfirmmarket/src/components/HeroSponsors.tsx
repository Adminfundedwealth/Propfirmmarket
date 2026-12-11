import { useState } from 'react';
import { Link } from 'wouter';
import { FirmLogo } from './FirmLogo';
import { firms, type Firm } from '../data/firms';
import { getFirmPath, getFirmSummary, hasListedPromoCode } from '../lib/firmService';
import { trackCopy } from '../lib/track';

const byName = (name: string) => firms.find((firm) => firm.name === name)!;

const MARKET_STYLE: Record<Firm['market'], { accent: string; end: string; glow: string; icon: string; label: string }> = {
  india:   { accent: '#f97316', end: '#ea580c', glow: 'rgba(249,115,22,0.15)', icon: '₹', label: 'Indian market' },
  forex:   { accent: '#fbbf24', end: '#f97316', glow: 'rgba(251,191,36,0.15)', icon: '💱', label: 'forex' },
  futures: { accent: '#a78bfa', end: '#7c3aed', glow: 'rgba(167,139,250,0.15)', icon: '📈', label: 'futures' },
  crypto:  { accent: '#22d3ee', end: '#0891b2', glow: 'rgba(34,211,238,0.15)', icon: '₿', label: 'crypto' },
};

const LEFT_PROFILES = [byName('FundedWealth'), byName('FundingPips')];
const RIGHT_PROFILES = [byName('Apex Trader'), byName('Crypto Fund Trader')];

function CopyBtn({ firm, code }: { firm: Firm; code: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    trackCopy(firm, code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button className="hs-copy" onClick={handleCopy} title={`Copy: ${code}`}>
      {copied ? '✓ Copied' : code}
    </button>
  );
}

function SponsorCard({ firm }: { firm: Firm }) {
  const style = MARKET_STYLE[firm.market];
  const accentColor = style.accent;
  const glowColor = style.glow;

  return (
    <div className="hs-card" style={{ '--hs-accent': accentColor, '--hs-glow': glowColor } as React.CSSProperties}>
      <div className="hs-market-tag" style={{ background: accentColor, color: '#000' }}>
        {style.icon} {style.label}
      </div>
      <div className="hs-sponsored" style={{ color: accentColor }}>PUBLIC PROFILE</div>

      <div className="hs-head">
        <FirmLogo name={firm.name} abbr={firm.logo} color={firm.color} size={32} radius={8} />
        <div className="hs-head-info">
          <div className="hs-name">{firm.name}</div>
          <div className="hs-badge">{firm.ctype} challenge</div>
        </div>
      </div>

      <div className="hs-tagline">{getFirmSummary(firm)}</div>

      <div className="hs-platforms">
        {firm.platforms.map(p => (
          <span key={p} className="hs-plat">{p}</span>
        ))}
      </div>

      <div className="hs-metrics">
        <div className="hs-metric">
          <div className="hs-metric-val" style={{ color: accentColor }}>{firm.split}%</div>
          <div className="hs-metric-lbl">Listed split</div>
        </div>
        <div className="hs-metric">
          <div className="hs-metric-val">{firm.maxAllocation}</div>
          <div className="hs-metric-lbl">Allocation listed</div>
        </div>
        <div className="hs-metric">
          <div className="hs-metric-val">{firm.inrPrice === 0 ? 'Not listed' : `₹${firm.inrPrice.toLocaleString('en-IN')}`}</div>
          <div className="hs-metric-lbl">Price listed</div>
        </div>
      </div>

      {hasListedPromoCode(firm) && <div className="hs-code-row">
        <span className="hs-code-label">Listed code:</span>
        <CopyBtn firm={firm} code={firm.code} />
      </div>}

      <Link className="hs-cta" href={getFirmPath(firm)} style={{ background: `linear-gradient(135deg, ${accentColor}, ${style.end})` }}>
        View {firm.name} profile →
      </Link>
    </div>
  );
}

export function HeroSponsors() {
  return (
    <>
      <div className="hs-col hs-left">
        {LEFT_PROFILES.map((firm) => <SponsorCard key={firm.id} firm={firm} />)}
      </div>
      <div className="hs-col hs-right">
        {RIGHT_PROFILES.map((firm) => <SponsorCard key={firm.id} firm={firm} />)}
      </div>
    </>
  );
}
