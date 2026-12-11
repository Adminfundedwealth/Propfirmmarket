import { Link } from 'wouter';
import type { PublicChallenge } from '@/lib/challengeService';
import { CompareChallengeButton } from './CompareChallengeButton';
import type { Firm } from '@/data/firms';
import { analytics } from '@/lib/analytics';
import { OUTBOUND_FIRM_REL } from '@/lib/sitePages';
import { visitUrl } from '@/lib/track';

function challengeTypeLabel(type: PublicChallenge['challengeType']) {
  return ({ '1step': '1-Step', '2step': '2-Step', instant: 'Instant', '24h': '24-Hour' })[type];
}

function priceLabel(challenge: PublicChallenge) {
  const { usd, inr } = challenge.firmListedPrice;
  return `${usd === 0 ? 'Free' : `$${usd}`} · ${inr === 0 ? 'Free' : `₹${inr.toLocaleString('en-IN')}`}`;
}

/**
 * `sponsoredFirm` (the challenge's featured firm) adds the "Sponsored" label and a tracked Visit
 * link; used by SponsoredChallenges.
 */
export function ChallengeCard({ challenge, sponsoredFirm }: { challenge: PublicChallenge; sponsoredFirm?: Firm }) {
  const sponsored = Boolean(sponsoredFirm);
  const visitHref = sponsoredFirm ? visitUrl(sponsoredFirm) : '';
  return (
    <article className={`pf-challenge-card${sponsored ? ' pf-challenge-card-sponsored' : ''}`}>
      {sponsored && <span className="pf-sponsored-badge">Sponsored</span>}
      <div className="pf-challenge-card-heading">
        <div className="pf-challenge-firm-mark" style={{ background: challenge.firm.color }} aria-hidden="true">
          {challenge.firm.logo}
        </div>
        <div className="pf-challenge-card-title">
          <p>{challenge.firmName}</p>
          <h2><Link href={`/challenge/${challenge.slug}`}>{challengeTypeLabel(challenge.challengeType)} rules profile</Link></h2>
        </div>
      </div>

      <div className="pf-challenge-summary">
        <div><span>Firm listing price</span><strong>{priceLabel(challenge)}</strong></div>
        <div>
          <span>Profit target in rule source</span>
          <strong>{challenge.profitTarget.kind === 'none' ? 'No target listed' : `${challenge.profitTarget.percentages.join('% / ')}%`}</strong>
        </div>
        <div><span>Maximum drawdown</span><strong>{challenge.maximumDrawdownPercent}%</strong></div>
        <div>
          <span>Daily drawdown</span>
          <strong>{challenge.dailyDrawdown.kind === 'none' ? 'None listed' : `${challenge.dailyDrawdown.value}%`}</strong>
        </div>
      </div>

      <div className="pf-challenge-card-meta">
        <span>{challenge.markets.map((market) => market[0].toUpperCase() + market.slice(1)).join(', ')}</span>
        <span>{challenge.platforms.join(', ')}</span>
      </div>

      <div className="pf-challenge-card-actions">
        <Link className="btn btn-g" href={`/challenge/${challenge.slug}`}>View rules profile</Link>
        <Link className="btn btn-o" href={challenge.firmProfilePath}>Firm profile</Link>
        {sponsoredFirm && visitHref && (
          <a
            className="btn btn-o"
            href={visitHref}
            target="_blank"
            rel={`${OUTBOUND_FIRM_REL} noreferrer`}
            onClick={() => analytics.track('affiliate_click', {
              firm: sponsoredFirm.slug ?? sponsoredFirm.name,
              firm_id: sponsoredFirm.id,
              placement: 'sponsored_challenges',
              page: analytics.getCurrentPath(),
            })}
          >
            Visit firm
          </a>
        )}
        <CompareChallengeButton challengeId={challenge.id} compact />
      </div>
    </article>
  );
}
