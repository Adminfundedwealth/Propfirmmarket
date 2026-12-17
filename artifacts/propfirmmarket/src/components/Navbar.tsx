import { useState, useRef, useEffect } from 'react';
import { Link } from 'wouter';
import { firms } from '../data/firms';
import { Logo } from './Logo';

interface NavbarProps {
  onNavTo: (section: string) => void;
  onOpenAI: () => void;
  onOpenSmartFinder: () => void;
}

interface NavItem {
  label: string;
  section: string;
  extraClass?: string;
  /** href: a real page. section: a part of the homepage. */
  children?: { label: string; section?: string; href?: string }[];
}

export function Navbar({ onNavTo, onOpenAI, onOpenSmartFinder }: NavbarProps) {
  const [mobOpen, setMobOpen]         = useState(false);
  const [dropOpen, setDropOpen]       = useState<string | null>(null);
  const [dropLeft, setDropLeft]       = useState(0);
  const [searchOpen, setSearchOpen]   = useState(false);
  const [query, setQuery]             = useState('');
  const searchRef = useRef<HTMLDivElement>(null);

  const results = query.trim().length > 1 ? firms.filter(f =>
    f.name.toLowerCase().includes(query.toLowerCase()) ||
    f.market.toLowerCase().includes(query.toLowerCase()) ||
    f.tags.some(t => t.toLowerCase().includes(query.toLowerCase()))
  ).slice(0, 5) : [];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false); setQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // The link row scrolls sideways, which would cut off a menu placed inside it. The menu is placed
  // against the navbar instead, under the item that opened it.
  const openDrop = (item: NavItem, el: HTMLElement) => {
    if (!item.children) { setDropOpen(null); return; }
    const navLeft = el.closest('.navbar')?.getBoundingClientRect().left ?? 0;
    setDropLeft(el.getBoundingClientRect().left - navLeft);
    setDropOpen(item.label);
  };

  const navGroups: NavItem[] = [
    { label: '🏠 Home', section: 'top' },
    { label: '💱 Markets', section: '', children: [
      { label: '🇮🇳 Indian Stock Market', href: '/indian-stock-market-prop-firms' },
      { label: '⚡ Instant Funding India', href: '/instant-funding-prop-firms-india' },
      { label: '📲 Firms That Accept UPI', href: '/prop-firms-accept-upi' },
      { label: '1️⃣ One-Step Prop Firms', href: '/one-step-prop-firms' },
      { label: '📊 Futures Prop Firms', href: '/futures-prop-firms' },
      { label: '💱 Forex Firms', section: 'forex' },
      { label: '📈 Futures Firms', section: 'futures' },
      { label: '₿ Crypto Firms', section: 'all' },
      { label: 'Featured profiles', section: 'topFirmsSec' },
    ]},
    { label: '🎮 Games', section: 'games' },
    { label: '🔧 Tools', section: '', children: [
      { label: '🔎 Prop Firm Finder', href: '/prop-firm-finder' },
      { label: '📐 Position Size Calculator', href: '/position-size-calculator' },
      { label: '📉 Drawdown Calculator', href: '/drawdown-calculator' },
      { label: '⚖️ Compare Firms', section: 'compare' },
      { label: '🎯 Pass Calculator', section: 'pass' },
      { label: '🛡️ Scam Detector', section: 'scam' },
      { label: '📅 News Calendar', section: 'calendar' },
      { label: '📺 Prop Firm TV', section: 'tv' },
    ]},
    { label: '⭐ Reviews', section: 'reviews' },
    { label: '💸 Payouts', section: 'payouts' },
    { label: '🏅 Awards', section: 'awards' },
    { label: '📚 Blog', section: 'blog' },
  ];

  const handleSearchSelect = () => {
    const el = document.getElementById('filterSec');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setQuery(''); setSearchOpen(false);
  };

  return (
    <>
      <nav className="navbar" onMouseLeave={() => setDropOpen(null)}>
        <div className="nav-logo" onClick={() => onNavTo('top')}>
          <Logo size={44} />
        </div>
        <ul className="nav-links">
          {/* Real pages first: the list scrolls on laptop widths and the last items get cut off. */}
          <li className="nav-item"><a onClick={() => onNavTo('top')} style={{ cursor: 'pointer' }}>🏠 Home</a></li>
          <li className="nav-item"><Link href="/firms">📚 All Firms</Link></li>
          <li className="nav-item"><Link href="/challenges">🎯 Challenges</Link></li>
          <li className="nav-item"><Link href="/best-prop-firms-india">🇮🇳 India</Link></li>
          {navGroups.filter(item => item.section !== 'top').map(item => (
            <li key={item.label} className="nav-item"
              onMouseEnter={(e) => openDrop(item, e.currentTarget)}
            >
              <a
                className={item.extraClass || ''}
                onClick={(e) => { if (item.children) { openDrop(item, e.currentTarget); } else { onNavTo(item.section); setDropOpen(null); } }}
                style={{ cursor: 'pointer' }}
              >
                {item.label}{item.children ? ' ▾' : ''}
              </a>
              {item.children && dropOpen === item.label && (
                <div className="nav-dropdown" style={{ left: dropLeft }}>
                  {item.children.map(c => c.href ? (
                    <Link key={c.label} className="nav-dd-item" href={c.href}>{c.label}</Link>
                  ) : (
                    <a key={c.label} className="nav-dd-item" onClick={() => { onNavTo(c.section!); setDropOpen(null); }}>
                      {c.label}
                    </a>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>

        <div className="nav-right">
          <div className="nav-search-wrap" ref={searchRef}>
            <span className="nav-search-icon" onClick={() => setSearchOpen(!searchOpen)}>🔍</span>
            {searchOpen && (
              <input
                className="nav-search-input"
                placeholder="Search firms..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                autoFocus
              />
            )}
          </div>
          {searchOpen && results.length > 0 && (
            <div className="nav-search-dropdown">
              {results.map(f => (
                <div key={f.id} className="nav-search-result" onClick={() => handleSearchSelect()}>
                  <div className="nsr-logo" style={{ background: f.color }}>{f.logo}</div>
                  <div className="nsr-info">
                    <div className="nsr-name">{f.name}</div>
                    <div className="nsr-meta">{f.market} • {f.ctype} challenge • {f.split}% split listed</div>
                  </div>
                  {f.features.includes('india') && <span className="nsr-india">🇮🇳</span>}
                </div>
              ))}
            </div>
          )}

          <button className="nav-aff" onClick={() => onNavTo('affiliate')}>Affiliate preview</button>
          <button className="btn btn-g nav-cta-btn" onClick={onOpenSmartFinder}>
            🎯 AI Match
          </button>
          <button className="btn btn-p nav-cta-btn" onClick={onOpenAI}>
            ✦ AI Chat
          </button>
        </div>
        <button className="ham" onClick={() => setMobOpen(true)}>☰</button>
      </nav>

      <div className={`mob-nav ${mobOpen ? 'open' : ''}`}>
        <div className="mob-nav-hd">
          <Logo size={40} />
          <button className="mob-nav-close" onClick={() => setMobOpen(false)}>✕</button>
        </div>

        <div className="mob-search-wrap">
          <input
            className="mob-search-input"
            placeholder="🔍 Search firms..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query.length > 1 && results.length > 0 && (
            <div className="mob-search-results">
              {results.map(f => (
                <div key={f.id} className="nav-search-result" onClick={() => { handleSearchSelect(); setMobOpen(false); }}>
                  <div className="nsr-logo" style={{ background: f.color }}>{f.logo}</div>
                  <div className="nsr-info">
                    <div className="nsr-name">{f.name}</div>
                    <div className="nsr-meta">{f.market}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {navGroups.map(item =>
          item.children ? (
            <div key={item.label}>
              <div className="mob-nav-group">{item.label}</div>
              {item.children.map(c => c.href ? (
                <Link key={c.label} className="mob-nav-child" href={c.href} onClick={() => setMobOpen(false)}>{c.label}</Link>
              ) : (
                <a key={c.label} className="mob-nav-child" onClick={() => { onNavTo(c.section!); setMobOpen(false); }}>{c.label}</a>
              ))}
            </div>
          ) : (
            <a key={item.label} onClick={() => { onNavTo(item.section); setMobOpen(false); }}>{item.label}</a>
          )
        )}
        <Link href="/firms" onClick={() => setMobOpen(false)}>📚 All Firms</Link>
        <Link href="/challenges" onClick={() => setMobOpen(false)}>🎯 Challenges</Link>
        <Link href="/best-prop-firms-india" onClick={() => setMobOpen(false)}>🇮🇳 Best in India</Link>
        <Link href="/cheapest-prop-firms" onClick={() => setMobOpen(false)}>💰 Cheapest</Link>
        <div style={{ marginTop: 'auto', padding: '16px 0', display: 'flex', gap: '8px' }}>
          <button className="btn btn-g" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { onOpenSmartFinder(); setMobOpen(false); }}>
            🎯 AI Match
          </button>
          <button className="btn btn-p" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { onOpenAI(); setMobOpen(false); }}>
            ✦ AI Chat
          </button>
        </div>
      </div>
    </>
  );
}
