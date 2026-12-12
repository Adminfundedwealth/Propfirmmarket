/**
 * Content for the site's information pages (about, contact, advertise, privacy, terms,
 * disclaimer). Shared by the React pages and the API server's prerenderer so crawlers and
 * visitors get the same text. Keep this file free of imports so both builds can use it.
 *
 * Inline links use `[label](href)`; renderers must escape text before turning them into links.
 */

export type InfoBlock = { p: string } | { ul: string[] };

export interface InfoSection {
  id: string;
  heading: string;
  blocks: InfoBlock[];
}

export type InfoPageKey = 'about' | 'contact' | 'advertise' | 'privacy' | 'terms' | 'disclaimer';

export interface InfoPage {
  key: InfoPageKey;
  path: string;
  /** <title> and og:title. */
  title: string;
  description: string;
  /** Breadcrumb / footer label. */
  label: string;
  eyebrow: string;
  h1: string;
  intro: string;
  schemaType: 'WebPage' | 'AboutPage' | 'ContactPage';
  /** Shown for legal pages, e.g. "12 December 2026". */
  effectiveDate?: string;
  /** Same date as YYYY-MM-DD, for structured data. */
  effectiveDateIso?: string;
  sections: InfoSection[];
}

export const SUPPORT_EMAIL = 'support@propfirmmarket.in';
export const PARTNER_EMAIL = 'partner@propfirmmarket.in';
export const LEGAL_EFFECTIVE_DATE = '12 December 2026';
export const LEGAL_EFFECTIVE_DATE_ISO = '2026-12-12';
export const AFFILIATE_DISCLOSURE = 'Some links are affiliate links; we may earn a commission. Sponsored placements are labelled.';
/** rel for every link that leaves the site for a firm (directly or via /go). */
export const OUTBOUND_FIRM_REL = 'sponsored nofollow noopener';
export const RATE_PLACEHOLDER = '₹____ / month';

export interface AdProduct {
  id: string;
  name: string;
  description: string;
}

export const AD_PRODUCTS: AdProduct[] = [
  { id: 'homepage-banner', name: 'Homepage banner', description: 'Banner placement on the PropFirmMarket homepage.' },
  { id: 'sidebar-banner', name: 'Sidebar banner (firm & guide pages)', description: 'Banner in the sidebar of firm profile and trading guide pages.' },
  { id: 'in-content-banner', name: 'In-content banner (guides)', description: 'Banner placed inside the body of trading guides.' },
  { id: 'featured-listing', name: 'Featured firm listing', description: 'Your firm highlighted in a labelled Featured slot in firm listings.' },
  { id: 'sponsored-comparison', name: 'Sponsored comparison placement', description: 'A labelled sponsored slot alongside challenge comparisons.' },
  { id: 'newsletter-social', name: 'Newsletter / social mention (optional)', description: 'A labelled mention in our newsletter or social channels, where available.' },
];

const mail = (address: string) => `[${address}](mailto:${address})`;

export const INFO_PAGES: Record<InfoPageKey, InfoPage> = {
  about: {
    key: 'about',
    path: '/about',
    title: 'About PropFirmMarket & How We Review Prop Firms',
    description:
      'What PropFirmMarket is, who it is for, and how we research and review prop trading firms: sources, re-checks, and how sponsored placements are kept separate.',
    label: 'About',
    eyebrow: 'ABOUT PROPFIRMMARKET',
    h1: 'About PropFirmMarket',
    intro:
      'PropFirmMarket is an information and comparison site for proprietary trading (prop) firms. It is run by the PropFirmMarket team.',
    schemaType: 'AboutPage',
    sections: [
      {
        id: 'what-we-do',
        heading: 'What the site does',
        blocks: [
          { p: 'We collect the published rules of prop firms and their challenges in one place so you can compare them side by side: listed prices in USD and INR, profit targets, daily and maximum drawdown limits, profit splits, payout timing, platforms and payment methods.' },
          { p: 'We also publish practical guides on how prop firm evaluations work and what to check before you pay for one. Start with the [firm directory](/firms), the [challenge rules directory](/challenges) or the [guides](/blog).' },
        ],
      },
      {
        id: 'who-its-for',
        heading: 'Who it is for',
        blocks: [
          { p: 'PropFirmMarket is for traders researching prop firms, especially traders in India. We show prices in INR alongside USD and note details that matter to Indian traders, such as which payment methods a firm lists.' },
          { p: 'The site is for information only. It is not investment advice — read our [disclaimer](/disclaimer).' },
        ],
      },
      {
        id: 'how-we-review',
        heading: 'How we review firms',
        blocks: [
          { ul: [
            'Sources: each profile is built from the firm’s own published material — its rules, FAQs and terms and conditions, its listed fees, its payout terms and its drawdown rules.',
            'Data is re-checked and dated: we revisit listings and update them when a firm changes its terms. Firms can change rules at any time, so always confirm on the firm’s own site before you buy.',
            'Sponsored placements are labelled and kept separate from rankings: paid placements are marked Sponsored or Ad, and payment never changes a firm’s review score or its position in our organic listings.',
            'No fake reviews: we do not publish fake reviews or ratings. See our [reviews and trust policy](/reviews).',
          ] },
          { p: `Spotted something out of date? Email ${mail(SUPPORT_EMAIL)} or use the [contact form](/contact).` },
        ],
      },
      {
        id: 'how-we-earn',
        heading: 'How the site is funded',
        blocks: [
          { p: 'Some links to firms are affiliate links, so we may earn a commission if you buy, at no extra cost to you. We also sell clearly labelled advertising — see [advertise with us](/advertise). Neither affects review scores or organic ranking.' },
          { p: 'Ownership: PropFirmMarket is run by the same team as FundedWealth, an Indian-market prop firm listed on this site. FundedWealth is shown first in our firm listings and is always marked “Our firm”. Its profile uses the same fields as every other firm, so compare it with the others before you buy.' },
        ],
      },
    ],
  },

  contact: {
    key: 'contact',
    path: '/contact',
    title: 'Contact PropFirmMarket',
    description: 'Contact the PropFirmMarket team: send a message about the site, a correction to a firm listing, or an advertising enquiry.',
    label: 'Contact',
    eyebrow: 'CONTACT',
    h1: 'Contact us',
    intro: 'Questions, corrections to a firm listing, or feedback about the site — send us a message and the PropFirmMarket team will get back to you.',
    schemaType: 'ContactPage',
    sections: [
      {
        id: 'email',
        heading: 'Email us',
        blocks: [
          { ul: [
            `General questions and corrections: ${mail(SUPPORT_EMAIL)}`,
            `Advertising and partnerships: ${mail(PARTNER_EMAIL)} — or see [advertise with us](/advertise).`,
          ] },
          { p: 'We cannot give personal investment advice or help with disputes between you and a prop firm; contact the firm directly for account issues.' },
        ],
      },
      {
        id: 'corrections',
        heading: 'Reporting a wrong firm listing',
        blocks: [
          { p: 'Prop firms change prices, rules and payout terms often. If a listing on PropFirmMarket is out of date, email us with the firm name, the page link, what is wrong, and a link to the firm’s own page that shows the current rule. We check every correction against the firm’s website before we update the listing.' },
          { p: 'Firms can also contact us to correct their own profile. We do not change review status or ranking because a firm asks or pays.' },
        ],
      },
      {
        id: 'response',
        heading: 'When to expect a reply',
        blocks: [
          { p: 'We read every message and usually reply within two working days. Advertising enquiries go to the partnerships team and get a media kit by email.' },
        ],
      },
    ],
  },

  advertise: {
    key: 'advertise',
    path: '/advertise',
    title: 'Advertise on PropFirmMarket | Prop Firm Advertising',
    description:
      'Reach traders researching prop firms. Banner, featured listing and sponsored comparison placements on PropFirmMarket. Media kit on request.',
    label: 'Advertise',
    eyebrow: 'ADVERTISE WITH US',
    h1: 'Advertise on PropFirmMarket',
    intro:
      'PropFirmMarket readers are traders actively researching prop firms and challenges — comparing rules, prices and payout terms before they buy, with a focus on traders in India.',
    schemaType: 'WebPage',
    sections: [
      {
        id: 'audience',
        heading: 'Audience',
        blocks: [
          { p: 'Visitors come to compare prop firm challenges, read firm profiles and learn how evaluations work. Media kit on request.' },
        ],
      },
      {
        id: 'policy',
        heading: 'Advertising policy',
        blocks: [
          { ul: [
            'Placements are paid in advance.',
            'Every paid placement is always labelled Sponsored or Ad.',
            'Advertising never affects review scores or organic ranking.',
            'We may decline advertising that is misleading or that we cannot verify.',
          ] },
          { p: `Email ${mail(PARTNER_EMAIL)} or use the enquiry form below.` },
        ],
      },
    ],
  },

  privacy: {
    key: 'privacy',
    path: '/privacy-policy',
    title: 'Privacy Policy | PropFirmMarket',
    description:
      'How PropFirmMarket collects and uses data: analytics and ad cookies, contact form data, server logs, outbound click tracking and your rights.',
    label: 'Privacy Policy',
    eyebrow: 'LEGAL',
    h1: 'Privacy policy',
    intro: 'This policy explains what information PropFirmMarket (propfirmmarket.in) collects, why, how long we keep it and the rights you have.',
    schemaType: 'WebPage',
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    effectiveDateIso: LEGAL_EFFECTIVE_DATE_ISO,
    sections: [
      {
        id: 'data-we-collect',
        heading: 'Information we collect',
        blocks: [
          { ul: [
            'Analytics cookies: we use Google Analytics to understand how the site is used (pages viewed, approximate location, device and browser type). IP addresses are anonymised.',
            'Advertising cookies: ad partners, including Google, may set cookies to show and measure ads (see “Cookies, advertising and your choices” below).',
            'Contact and advertising forms: when you send a message or an advertising enquiry we store what you enter — name, email, subject and message, and for advertisers company, phone, website, products of interest and budget — plus the page you sent it from, your browser’s user agent and a one-way hash of your IP address (used to prevent abuse).',
            'Server logs: our servers record standard request data such as request path, time, status code and IP address to keep the site secure and working.',
            'Outbound click tracking: when you follow a “Visit firm” link (our /go links) we record the firm, the page path you came from, the referrer and the time of the click. We also record when a listed promo code is copied.',
          ] },
          { p: 'We do not ask for payment details or government identifiers, and we do not sell your personal data.' },
        ],
      },
      {
        id: 'purposes',
        heading: 'How we use it',
        blocks: [
          { ul: [
            'To run, secure and improve the site and fix errors.',
            'To understand which pages and firms are useful to readers.',
            'To reply to your messages and advertising enquiries.',
            'To measure affiliate referrals and advertising, and to show ads.',
            'To prevent spam and abuse and to meet legal obligations.',
          ] },
        ],
      },
      {
        id: 'cookies',
        heading: 'Cookies, advertising and your choices',
        blocks: [
          { p: 'Third-party vendors, including Google, use cookies to serve ads based on a user\'s prior visits to this website or other websites. Google\'s use of advertising cookies enables it and its partners to serve ads to users based on their visit to this site and/or other sites on the Internet.' },
          { p: 'You can opt out of personalised advertising in [Google Ads Settings](https://www.google.com/settings/ads). You can also opt out of some third-party vendors’ use of cookies for personalised advertising at [aboutads.info](https://www.aboutads.info/choices/), and in the EEA at [youronlinechoices.eu](https://youronlinechoices.eu).' },
          { p: 'Analytics and advertising cookies are controlled by the cookie consent banner on the site. Until you make a choice only essential storage is used, and Google tags run in consent mode with analytics and advertising storage denied. You can choose “Accept all”, “Essential only”, or pick Analytics and Advertising separately under “Settings”, and change your choice at any time with the “Cookie settings” link in the site footer.' },
          { p: 'Your choice is saved in your browser’s local storage and in a first-party cookie named pfm_consent (kept for one year). This is an essential cookie: it only records your choice. You can also block or delete cookies in your browser settings; the site still works without them.' },
        ],
      },
      {
        id: 'retention',
        heading: 'How long we keep it',
        blocks: [
          { ul: [
            'Contact and advertising messages: up to 24 months after our last exchange, unless we need them longer for a legal reason.',
            'Click records: kept as aggregated statistics; individual click rows for up to 24 months.',
            'Server logs: typically up to 90 days.',
            'Analytics data: according to the retention settings of Google Analytics (up to 14 months).',
          ] },
        ],
      },
      {
        id: 'sharing',
        heading: 'Who we share it with',
        blocks: [
          { p: 'We use service providers to host the site and database, and to provide analytics and advertising. They process data on our behalf or under their own privacy policies. We may disclose information if required by law. We do not sell personal data.' },
        ],
      },
      {
        id: 'your-rights',
        heading: 'Your rights',
        blocks: [
          { p: 'In line with India’s Digital Personal Data Protection Act, 2023, and similar laws, you can ask us to:' },
          { ul: [
            'Access: tell you what personal data we hold about you.',
            'Correction: correct or complete inaccurate data.',
            'Erasure: delete your data when it is no longer needed or you withdraw consent.',
            'Withdraw consent: for example to cookies, through the consent banner or your browser.',
            'Grievance: raise a complaint about how we handle your data. We aim to respond within 30 days.',
          ] },
          { p: `To make a request or raise a grievance, email ${mail(SUPPORT_EMAIL)}. We may need to verify your identity before acting on a request.` },
        ],
      },
      {
        id: 'children',
        heading: 'Children',
        blocks: [{ p: 'The site is not intended for anyone under 18, and we do not knowingly collect their data.' }],
      },
      {
        id: 'changes',
        heading: 'Changes to this policy',
        blocks: [{ p: 'We may update this policy. The effective date above shows when it last changed.' }],
      },
      {
        id: 'contact',
        heading: 'Contact',
        blocks: [{ p: `Questions about privacy: ${mail(SUPPORT_EMAIL)}.` }],
      },
    ],
  },

  terms: {
    key: 'terms',
    path: '/terms',
    title: 'Terms of Use | PropFirmMarket',
    description: 'The terms of use for PropFirmMarket: information only, third-party sites and affiliate links, intellectual property, limitation of liability and governing law.',
    label: 'Terms',
    eyebrow: 'LEGAL',
    h1: 'Terms of use',
    intro: 'By using PropFirmMarket (propfirmmarket.in) you agree to these terms. If you do not agree, please do not use the site.',
    schemaType: 'WebPage',
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    effectiveDateIso: LEGAL_EFFECTIVE_DATE_ISO,
    sections: [
      {
        id: 'information-only',
        heading: 'Information only',
        blocks: [
          { p: 'The site provides general information about prop trading firms and their programmes. It is not investment, financial, legal or tax advice. See the [disclaimer](/disclaimer).' },
        ],
      },
      {
        id: 'accuracy',
        heading: 'No guarantee of accuracy',
        blocks: [
          { p: 'We try to keep listings accurate and up to date, but firms change their prices, rules and terms without notice. We do not guarantee that any information is complete, current or error-free. Always confirm details on the firm’s own website before you buy.' },
        ],
      },
      {
        id: 'third-party',
        heading: 'Third-party sites',
        blocks: [
          { p: 'The site links to websites we do not control, including prop firms. We are not responsible for their content, products, services or practices. Any purchase you make is between you and that firm, under its terms.' },
        ],
      },
      {
        id: 'affiliate-links',
        heading: 'Affiliate links and sponsored content',
        blocks: [
          { p: 'Some links are affiliate links: we may earn a commission if you buy through them, at no extra cost to you. Some listings and placements are paid for and marked Sponsored or Ad. Payment never changes review scores or organic ranking.' },
        ],
      },
      {
        id: 'acceptable-use',
        heading: 'Acceptable use',
        blocks: [
          { p: 'Do not misuse the site: no attempts to disrupt it, gain unauthorised access, scrape it at a rate that affects other users, or send spam through our forms.' },
        ],
      },
      {
        id: 'ip',
        heading: 'Intellectual property',
        blocks: [
          { p: 'The site’s content, design and branding belong to PropFirmMarket or its licensors. Firm names and logos belong to their owners. You may share links and short quotes with attribution; do not copy substantial parts of the site without permission.' },
        ],
      },
      {
        id: 'liability',
        heading: 'Limitation of liability',
        blocks: [
          { p: 'The site is provided “as is”. To the extent permitted by law, PropFirmMarket is not liable for any loss or damage arising from your use of the site or reliance on its information, including fees paid to prop firms or trading losses.' },
        ],
      },
      {
        id: 'law',
        heading: 'Governing law',
        blocks: [
          { p: 'These terms are governed by the laws of India, and the courts of India have jurisdiction over any dispute.' },
        ],
      },
      {
        id: 'changes',
        heading: 'Changes',
        blocks: [
          { p: 'We may update these terms. Continued use of the site after a change means you accept the updated terms. The effective date above shows when they last changed.' },
        ],
      },
      {
        id: 'contact',
        heading: 'Contact',
        blocks: [{ p: `Questions about these terms: ${mail(SUPPORT_EMAIL)}.` }],
      },
    ],
  },

  disclaimer: {
    key: 'disclaimer',
    path: '/disclaimer',
    title: 'Disclaimer & Affiliate Disclosure | PropFirmMarket',
    description: 'PropFirmMarket is an information and comparison site, not investment advice and not registered with SEBI. How affiliate links and sponsored listings work.',
    label: 'Disclaimer',
    eyebrow: 'LEGAL',
    h1: 'Disclaimer',
    intro: 'PropFirmMarket is an information and comparison site about prop trading firms.',
    schemaType: 'WebPage',
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    effectiveDateIso: LEGAL_EFFECTIVE_DATE_ISO,
    sections: [
      {
        id: 'not-advice',
        heading: 'Not investment advice',
        blocks: [
          { p: 'Nothing on this site is investment, financial, legal or tax advice, or a recommendation to buy any product. PropFirmMarket is NOT registered with the Securities and Exchange Board of India (SEBI) as an investment adviser or research analyst.' },
        ],
      },
      {
        id: 'risk',
        heading: 'Prop firm challenges carry risk',
        blocks: [
          { p: 'Prop firm challenges are simulated evaluations that you pay a fee to take. Most traders do not pass, fees are usually non-refundable, and you can lose the full amount you pay. Payouts depend on each firm’s rules and on the firm continuing to operate. Trading involves risk.' },
        ],
      },
      {
        id: 'data',
        heading: 'Information can change',
        blocks: [
          { p: 'Prices, rules and terms change, sometimes without notice. Listings may be out of date or contain errors. Verify every detail on the firm’s own website before you buy.' },
        ],
      },
      {
        id: 'affiliate-disclosure',
        heading: 'Affiliate links and sponsored listings',
        blocks: [
          { ul: [
            'Some links on this site are affiliate links. If you buy through them we may earn a commission, at no extra cost to you.',
            'Some listings and placements are paid for and are marked Sponsored or Ad.',
            'Sponsorship never changes review scores or organic ranking.',
          ] },
          { p: 'Read more about [how we review firms](/about#how-we-review).' },
        ],
      },
      {
        id: 'contact',
        heading: 'Contact',
        blocks: [{ p: `Questions: ${mail(SUPPORT_EMAIL)}.` }],
      },
    ],
  },
};

/** Order used for footer / cross links. */
export const INFO_PAGE_LINKS: InfoPageKey[] = ['about', 'contact', 'advertise', 'privacy', 'terms', 'disclaimer'];

const INLINE_LINK = /\[([^\]]+)\]\(((?:\/|https?:\/\/|mailto:)[^)\s]*)\)/g;

export type InlinePart = { text: string } | { text: string; href: string };

/** Splits `[label](href)` links out of a content string. */
export function parseInline(value: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const match of value.matchAll(INLINE_LINK)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ text: value.slice(last, index) });
    parts.push({ text: match[1], href: match[2] });
    last = index + match[0].length;
  }
  if (last < value.length) parts.push({ text: value.slice(last) });
  return parts;
}
