import type { Firm } from '@/data/firms';
import type { PublicChallenge } from '@/lib/challengeService';
import { AFFILIATE_DISCLOSURE } from '@/lib/sitePages';
import { ChallengeCard } from './ChallengeCard';
import { FirmCard } from './FirmCard';

/** Firms in a paid featured period, in their existing list order. */
export function getFeaturedFirms(list: readonly Firm[]): Firm[] {
  return list.filter((firm) => firm.featured === true);
}

function SponsoredBox({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="pf-sponsored-box" aria-labelledby={id}>
      <div className="pf-sponsored-box-head">
        <h2 id={id}>{title}</h2>
        <span className="pf-sponsored-badge">Sponsored</span>
      </div>
      <p className="pf-affiliate-note">
        Paid placement. It does not change the order of the directory below or any listed data. {AFFILIATE_DISCLOSURE}
      </p>
      {children}
    </section>
  );
}

/**
 * Labelled "Sponsored" box listing featured firms. A separate box above the directory: the main
 * list keeps its own order and contents. Renders nothing when no firm is featured.
 */
export function SponsoredFirms({ firms }: { firms: readonly Firm[] }) {
  const featured = getFeaturedFirms(firms);
  if (featured.length === 0) return null;
  return (
    <SponsoredBox id="pf-sponsored-firms-title" title="Sponsored firms">
      <div className="pf-firm-grid">
        {featured.map((firm) => <FirmCard firm={firm} key={firm.id} sponsored />)}
      </div>
    </SponsoredBox>
  );
}

/** Same as SponsoredFirms, for the challenge directory: the featured firms' challenges. */
export function SponsoredChallenges({ challenges, firms }: { challenges: readonly PublicChallenge[]; firms: readonly Firm[] }) {
  const featured = new Map(getFeaturedFirms(firms).map((firm) => [firm.id, firm]));
  const items = challenges.filter((challenge) => featured.has(challenge.firmId));
  if (items.length === 0) return null;
  return (
    <SponsoredBox id="pf-sponsored-challenges-title" title="Sponsored challenges">
      <div className="pf-challenge-grid">
        {items.map((challenge) => (
          <ChallengeCard challenge={challenge} sponsoredFirm={featured.get(challenge.firmId)} key={challenge.id} />
        ))}
      </div>
    </SponsoredBox>
  );
}
