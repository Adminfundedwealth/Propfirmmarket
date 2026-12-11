type PlatformStyle = { label: string; mark: string; bg: string; fg?: string };

// Simple brand-coloured marks for trading platforms (not official logos).
const PLATFORMS: Record<string, PlatformStyle> = {
  mt4: { label: 'MT4', mark: '4', bg: 'linear-gradient(135deg,#3b82f6,#1d4ed8)' },
  mt5: { label: 'MT5', mark: '5', bg: 'linear-gradient(135deg,#22c55e,#15803d)' },
  ctrader: { label: 'cTrader', mark: 'cT', bg: 'linear-gradient(135deg,#ef4444,#b91c1c)' },
  tradingview: { label: 'TradingView', mark: 'TV', bg: '#f8fafc', fg: '#0f172a' },
  ninjatrader: { label: 'NinjaTrader', mark: 'NT', bg: 'linear-gradient(135deg,#fb923c,#ea580c)' },
  tradovate: { label: 'Tradovate', mark: 'Td', bg: 'linear-gradient(135deg,#14b8a6,#0f766e)' },
  rithmic: { label: 'Rithmic', mark: 'R', bg: 'linear-gradient(135deg,#3b5bdb,#1e3a8a)' },
  'match trader': { label: 'Match Trader', mark: 'M', bg: 'linear-gradient(135deg,#8b5cf6,#5b21b6)' },
  tradelocker: { label: 'TradeLocker', mark: 'TL', bg: 'linear-gradient(135deg,#34d399,#059669)' },
  dxtrade: { label: 'DXTrade', mark: 'DX', bg: 'linear-gradient(135deg,#60a5fa,#2563eb)' },
  quantower: { label: 'Quantower', mark: 'Q', bg: 'linear-gradient(135deg,#64748b,#334155)' },
  volumetrica: { label: 'Volumetrica', mark: 'V', bg: 'linear-gradient(135deg,#a78bfa,#7c3aed)' },
  atas: { label: 'ATAS', mark: 'A', bg: 'linear-gradient(135deg,#f43f5e,#be123c)' },
  bookmap: { label: 'Bookmap', mark: 'B', bg: 'linear-gradient(135deg,#f59e0b,#b45309)' },
  bybit: { label: 'Bybit', mark: 'By', bg: 'linear-gradient(135deg,#fbbf24,#d97706)', fg: '#111' },
  'sierra chart': { label: 'Sierra Chart', mark: 'SC', bg: 'linear-gradient(135deg,#0ea5e9,#0369a1)' },
  web: { label: 'Web', mark: 'web', bg: 'linear-gradient(135deg,#06b6d4,#0e7490)' },
  mobile: { label: 'Mobile app', mark: 'mobile', bg: 'linear-gradient(135deg,#10b981,#047857)' },
  other: { label: 'Other', mark: '•••', bg: '#334155' },
};

function styleFor(p: string): PlatformStyle {
  const s = PLATFORMS[p.trim().toLowerCase()];
  if (s) return s;
  const letters = p.replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || '?';
  return { label: p, mark: letters, bg: '#334155' };
}

export function platformLabel(p: string): string {
  return styleFor(p).label;
}

function Mark({ mark, size }: { mark: string; size: number }) {
  const g = Math.round(size * 0.55);
  if (mark === 'web') {
    return (
      <svg width={g} height={g} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" />
      </svg>
    );
  }
  if (mark === 'mobile') {
    return (
      <svg width={g} height={g} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="6" y="2" width="12" height="20" rx="3" /><path d="M11 18h2" />
      </svg>
    );
  }
  const fontSize = Math.round(size * (mark.length > 2 ? 0.3 : mark.length === 2 ? 0.38 : 0.48));
  return <span style={{ fontSize, lineHeight: 1 }}>{mark}</span>;
}

export function PlatformIcon({ p, size = 30, className = '' }: { p: string; size?: number; className?: string }) {
  const s = styleFor(p);
  return (
    <span
      className={`plat-icon ${className}`}
      title={s.label}
      aria-label={s.label}
      style={{ width: size, height: size, background: s.bg, color: s.fg || '#fff' }}
    >
      <Mark mark={s.mark} size={size} />
    </span>
  );
}

export function PlatformChip({ p, className = 'plat-chip' }: { p: string; className?: string }) {
  return (
    <span className={className}>
      <PlatformIcon p={p} size={18} />
      {platformLabel(p)}
    </span>
  );
}
