import { EcosystemBar } from '@/components/EcosystemBar';
import { PublicSiteHeader } from '@/components/PublicSiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PageMetadata } from '@/components/PageMetadata';
import { PassCalculator } from '@/components/PassCalculator';

/**
 * Trader tools moved off the homepage. Only tools that work without a live data
 * feed are shown; the calendar, payout and scam sections return once their data exists.
 */
export function ToolsPage() {
  return (
    <>
      <PageMetadata
        title="Challenge Plan Checker | PropFirmMarket"
        description="Check your win rate, risk per trade and strategy against prop firm challenge rules before you pay for a challenge."
        url="https://propfirmmarket.in/tools"
      />
      <EcosystemBar />
      <PublicSiteHeader />
      <main id="plan-checker">
        <PassCalculator />
      </main>
      <div className="pfm-ui"><SiteFooter /></div>
    </>
  );
}
