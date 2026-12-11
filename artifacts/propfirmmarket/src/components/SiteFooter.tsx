import { Link } from 'wouter';
import { Logo } from './Logo';

const COLUMNS = [
  {
    title: 'Compare',
    links: [
      { href: '/firms', label: 'All prop firms' },
      { href: '/challenges', label: 'Challenge rules' },
      { href: '/compare', label: 'Compare challenges' },
    ],
  },
  {
    title: 'Tools',
    links: [
      { href: '/tools', label: 'Challenge plan checker' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { href: '/blog', label: 'Blog' },
      { href: '/reviews', label: 'Review policy' },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link href="/" aria-label="PropFirmMarket home"><Logo size={36} /></Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Independent comparison site for prop firms, built for traders in India. Not a prop firm, broker or financial adviser.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-semibold text-foreground">{column.title}</h2>
            <ul className="mt-3 space-y-1">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-9 items-center text-sm text-muted-foreground hover:text-primary">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border">
        <p className="mx-auto w-full max-w-6xl px-5 py-6 text-xs leading-relaxed text-muted-foreground">
          Trading carries a high risk of loss. Most prop firm challenges are not passed. Information on this site can be out of date; check every price and rule with the firm before you pay.
          {' '}© {new Date().getFullYear()} PropFirmMarket.
        </p>
      </div>
    </footer>
  );
}
