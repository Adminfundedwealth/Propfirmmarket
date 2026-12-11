import type { ReactNode } from 'react';

const svg = (children: ReactNode, fill = 'none') => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill={fill} stroke={fill === 'none' ? 'currentColor' : 'none'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const DiscordIcon = svg(<>
  <path fill="#fff" d="M19 6.5A16 16 0 0 0 15 5.2l-.5 1a14.6 14.6 0 0 0-5 0l-.5-1A16 16 0 0 0 5 6.5C2.5 10.3 1.8 14 2.1 17.6A16 16 0 0 0 7 20l1-1.6a10 10 0 0 1-1.6-.8l.4-.3a11.4 11.4 0 0 0 10.4 0l.4.3c-.5.3-1 .6-1.6.8l1 1.6a16 16 0 0 0 4.9-2.4c.4-4.2-.6-7.9-2.9-11.1z" />
  <circle cx="9" cy="13.4" r="1.6" fill="#5865F2" /><circle cx="15" cy="13.4" r="1.6" fill="#5865F2" />
</>, '#fff');
const TelegramIcon = svg(<path fill="#fff" d="M21.5 4.5 2.9 11.7c-1.2.5-1.2 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.8-.8l3.2-15.1c.3-1.3-.5-1.9-1.4-1.5zM8.9 14.5l9.6-6.1c.5-.3.9-.1.5.2l-8.2 7.4-.3 3.4-1.6-4.9z" />, '#fff');
const WhatsAppIcon = svg(<>
  <path fill="none" stroke="#fff" strokeWidth="1.8" d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" />
  <path fill="#fff" d="M9 8.5c.2-.4.4-.5.7-.5h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.4.7 1.4 1.9 2.7 2.4.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.3.2.3.4 0 .5-.2 1.2-.8 1.6-.6.4-1.6.6-3.3-.2-2.2-1-3.6-3.2-3.8-3.5-.4-.5-1-1.6-.8-2.7.1-.6.3-.9.4-1.1z" />
</>, '#fff');
const YouTubeIcon = svg(<>
  <rect x="2" y="5" width="20" height="14" rx="4" fill="#fff" />
  <path d="M10 9v6l5-3z" fill="#FF0000" />
</>, '#fff');

const UsersIcon = svg(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.7c2 .7 3.2 2.6 3.5 5.3" /></>);
const PinIcon = svg(<><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>);
const ChatIcon = svg(<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.7A8 8 0 1 1 21 12z" />);
const NewsIcon = svg(<><rect x="3" y="4" width="15" height="16" rx="2" /><path d="M18 8h3v10a2 2 0 0 1-2 2M7 8h7M7 12h7M7 16h4" /></>);

const communityStats = [
  { icon: UsersIcon, value: 'Not connected', label: 'Community channels' },
  { icon: PinIcon, value: 'India', label: 'Regional focus' },
  { icon: ChatIcon, value: 'Preview', label: 'Discussion format' },
  { icon: NewsIcon, value: 'Not connected', label: 'Trading news + deals' },
];

const channels = [
  {
    platform: 'Discord', icon: DiscordIcon, color: '#5865F2',
    desc: 'This channel is not connected to the public site. No member or live discussion data is available.',
    badge: 'Coming soon',
  },
  {
    platform: 'Telegram', icon: TelegramIcon, color: '#229ED9',
    desc: 'This channel is not connected to the public site. No live updates or alerts are available.',
    badge: 'Coming soon',
  },
  {
    platform: 'WhatsApp', icon: WhatsAppIcon, color: '#25D366',
    desc: 'This channel is not connected to the public site. No member or discussion data is available.',
    badge: 'Coming soon',
  },
  {
    platform: 'YouTube', icon: YouTubeIcon, color: '#FF0000',
    desc: 'A video channel is not connected to this public section.',
    badge: 'Coming soon',
  },
];

export function CommunitySection() {
  return (
    <>
      <div className="sec-divider">
        <div className="sec-divider-line"></div>
        <span className="sec-divider-label">🤝 Community</span>
        <div className="sec-divider-line"></div>
      </div>
      <section className="community-sec" id="communitySec">
        <div className="comm-hdr">
          <div>
            <h2 className="sec-title">🤝 Community updates</h2>
            <p className="sec-sub">Community channels are not connected. This section does not show live discussions, member counts, or current updates.</p>
          </div>
        </div>

        <div className="comm-stats">
          {communityStats.map((s, i) => (
            <div key={i} className="comm-stat">
              <span className="comm-stat-icon">{s.icon}</span>
              <span className="comm-stat-val">{s.value}</span>
              <span className="comm-stat-lbl">{s.label}</span>
            </div>
          ))}
        </div>

        <div className="comm-channels">
          {channels.map((c, i) => (
            <div key={i} className="comm-channel" style={{ '--ch-color': c.color } as React.CSSProperties}>
              <div className="cc-top">
                <div className="cc-icon" style={{ background: c.color }}>{c.icon}</div>
                <div className="cc-info">
                  <div className="cc-platform">{c.platform}</div>
                  <div className="cc-members">Not connected</div>
                </div>
                <div className="cc-badge">{c.badge}</div>
              </div>
              <p className="cc-desc">{c.desc}</p>
              <button type="button" className="cc-join-btn" style={{ background: c.color }} disabled>
                Coming soon
              </button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
