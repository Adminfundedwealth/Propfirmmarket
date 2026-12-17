import logoImg from '/logo.png';
import { INFO_PAGES, INFO_PAGE_LINKS } from '../lib/sitePages';
import { CookieSettingsLink } from './CookieConsent';

interface Props {
  onNavTo: (s: string) => void;
  onOpenAI: () => void;
}

export function Footer({ onNavTo, onOpenAI }: Props) {
  return (
    <footer>
      <div className="ft-top">
        <div>
          <div className="ft-brand-name">
            <img src={logoImg} alt="PropFirmMarket" style={{ height: '28px', objectFit: 'contain' }} />
            PropFirmMarket
          </div>
          <p className="ft-desc">Public comparison platform for prop firms. Built to help traders compare challenge rules, pricing, and payouts transparently.</p>
          <div className="ft-soc">
            <span>YT</span><span>DC</span><span>IG</span><span>WA</span>
          </div>
        </div>
        <div className="ft-col">
          <h4>Platform</h4>
          <ul className="ft-links">
            <li><a onClick={() => onNavTo('all')}>All Firms</a></li>
            <li><a onClick={() => onNavTo('forex')}>Forex</a></li>
            <li><a onClick={() => onNavTo('futures')}>Futures</a></li>
            <li><a onClick={() => onNavTo('instant')}>Instant</a></li>
            <li><a href="/best-prop-firms-india">Best in India</a></li>
            <li><a href="/indian-stock-market-prop-firms">Indian Stock Market</a></li>
            <li><a href="/instant-funding-prop-firms-india">Instant in India</a></li>
            <li><a href="/prop-firms-accept-upi">UPI Firms</a></li>
            <li><a href="/cheapest-prop-firms">Cheapest</a></li>
            <li><a href="/one-step-prop-firms">One-Step Firms</a></li>
            <li><a href="/futures-prop-firms">Futures Firms</a></li>
            <li><a href="/blog">Guides</a></li>
          </ul>
        </div>
        <div className="ft-col">
          <h4>Features</h4>
          <ul className="ft-links">
            <li><a onClick={() => onNavTo('games')}>Games</a></li>
            <li><a onClick={() => onNavTo('affiliate')}>Affiliate</a></li>
            <li><a onClick={onOpenAI}>AI Finder</a></li>
          </ul>
        </div>
        <div className="ft-col">
          <h4>Tools</h4>
          <ul className="ft-links">
            <li><a href="/prop-firm-finder">Firm Finder</a></li>
            <li><a href="/position-size-calculator">Position Size Calculator</a></li>
            <li><a href="/drawdown-calculator">Drawdown Calculator</a></li>
            <li><a href="/prop-firm-fees-india-report">Fees Report</a></li>
            <li><a onClick={() => onNavTo('news')}>News</a></li>
            <li><a onClick={() => onNavTo('giveaway')}>Giveaways</a></li>
            <li><a href="/contact">Contact</a></li>
          </ul>
        </div>
        <div className="ft-col">
          <h4>Company</h4>
          <ul className="ft-links">
            {INFO_PAGE_LINKS.map((key) => (
              <li key={key}><a href={INFO_PAGES[key].path}>{INFO_PAGES[key].label}</a></li>
            ))}
            <li><CookieSettingsLink /></li>
          </ul>
        </div>
      </div>
      <div className="ft-bot">
        <span>© 2026 PropFirmMarket. Trading involves risk.</span>
      </div>
    </footer>
  );
}
