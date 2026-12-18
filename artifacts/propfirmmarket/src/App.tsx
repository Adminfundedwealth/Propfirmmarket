import { useState, useEffect, useRef } from 'react';
import { Router, Route, Switch, useLocation } from 'wouter';
import { BgCanvas } from './components/BgCanvas';
import { Navbar } from './components/Navbar';
import { Ticker } from './components/Ticker';
import { Hero } from './components/Hero';
import { TopFirmsPreview } from './components/TopFirmsPreview';
import { HeroSponsors } from './components/HeroSponsors';
import { AdSlot } from './components/AdSlot';
import { ChallengeCompare } from './components/ChallengeCompare';
import { FirmsSection } from './components/FirmsSection';
import { CompareSection } from './components/CompareSection';
import { ReviewsPolicyPage, ReviewsSection } from './components/ReviewsSection';
import { PayoutTracker } from './components/PayoutTracker';
import { ScamDetector } from './components/ScamDetector';
import { PassCalculator } from './components/PassCalculator';
import { SmartAiFinder } from './components/SmartAiFinder';
import { AwardsSection } from './components/AwardsSection';
import { BlogSection } from './components/BlogSection';
import { CommunitySection } from './components/CommunitySection';
import { ChampionshipSection } from './components/ChampionshipSection';
import { WhySection } from './components/WhySection';
import { AiAssistant } from './components/AiAssistant';
import { EconomicCalendar } from './components/EconomicCalendar';
import { PropFirmTV } from './components/PropFirmTV';
import { UnlistedFirms } from './components/UnlistedFirms';
import { Footer } from './components/Footer';
import { HomeSchema } from './components/SchemaMarkup';
import { PageMetadata } from './components/PageMetadata';
import { BlogListPage } from './pages/BlogListPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { ChallengeDirectoryPage } from './pages/ChallengeDirectoryPage';
import { ChallengeDetailPage } from './pages/ChallengeDetailPage';
import { ComparePage } from './pages/ComparePage';
import { ChallengeSizeComparePage } from './pages/ChallengeSizeComparePage';
import { CheapestPropFirmsPage } from './pages/CheapestPropFirmsPage';
import { IndiaPropFirmsPage } from './pages/IndiaPropFirmsPage';
import { GuidePage } from './pages/GuidePage';
import { guidePages } from './lib/guidePages';
import { hindiPages } from './lib/hindiPages';
import { toolPages } from './lib/toolPages';
import { REPORT_PATH, buildFeesReport } from './lib/feesReport';
import { DrawdownTool, FinderTool, PositionSizeTool } from './components/TradeTools';
import { FirmDirectoryPage } from './pages/FirmDirectoryPage';
import { FirmDetailPage } from './pages/FirmDetailPage';
import NotFound from './pages/not-found';
import { SeoDashboard } from './pages/SeoDashboard';
import { TerminalPage } from './pages/TerminalPage';
import { ContactPage } from './pages/ContactPage';
import { AdvertisePage } from './pages/AdvertisePage';
import { InfoContentPage } from './components/InfoPageLayout';
import { INFO_PAGES } from './lib/sitePages';
import { getAboutPage } from './lib/siteFacts';
import { CookieConsent, CookieSettingsLink } from './components/CookieConsent';
import { PUBLIC_SITE_PATHS } from './lib/publicSite';
import { getUser, createGuestUser, hasSeenWelcome, markWelcomeSeen, CURRENT_PLATFORM, SUBDOMAIN_SECTIONS } from './utils/ecosystem';
import { showWelcomePopup, initExitIntent } from './utils/popup';
import { analytics } from './lib/analytics';
import './index.css';


function scrollToSection(id: string) {
  const map: Record<string, string> = {
    tournament: 'tournamentSec', games: 'gamesSec', affiliate: 'affiliateSec',
    news: 'calendarSec', giveaway: 'gwTool', calc: 'calcTool',
    challenges: 'challengeSec', forex: 'filterSec', futures: 'filterSec', all: 'filterSec',
    compare: 'compareSec', reviews: 'reviewsSec', payouts: 'payoutSec',
    awards: 'awardsSec', blog: 'blogSec', scam: 'scamSec',
    data: 'dataDashSec', pass: 'passCalcSec', community: 'communitySec',
    dashboard: 'dashboardSec', top: 'top',
    loyalty: 'loyaltySec', calendar: 'calendarSec', tv: 'tvSec',
    unlisted: 'unlistedSec', blacklist: 'unlistedSec',
    ecosystem: 'ecosystemSec',
  };
  const elId = map[id] || id;
  if (elId === 'top') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const el = document.getElementById(elId);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function HomePage() {
  const [aiOpen, setAiOpen] = useState(false);
  const [smartFinderOpen, setSmartFinderOpen] = useState(false);
  const [heroSearch, setHeroSearch] = useState('');


  useEffect(() => {
    let user = getUser();
    if (!user) user = createGuestUser();

    if (!hasSeenWelcome()) {
      const timer = setTimeout(() => {
        markWelcomeSeen();
        showWelcomePopup();
      }, 4000);
      const cleanupExit = initExitIntent();
      return () => { clearTimeout(timer); cleanupExit(); };
    }

    const cleanupExit = initExitIntent();
    return cleanupExit;
  }, []);

  return (
    <>
      <BgCanvas />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <Navbar onNavTo={scrollToSection} onOpenAI={() => setAiOpen(true)} onOpenSmartFinder={() => setSmartFinderOpen(true)} />
        <Ticker />
        <HomeSchema />
        <PageMetadata
          title="Compare Prop Firms in India: ₹ Fees, Rules & UPI | PropFirmMarket"
          description="Compare prop firms by challenge fee in rupees, loss limits, profit split and UPI payment. Every rule is read on the firm's own website, with the date we checked it."
          url="https://propfirmmarket.in/"
        />
        <div className="hero-sponsors-wrap">
          <Hero onNavTo={scrollToSection} onOpenAI={() => setSmartFinderOpen(true)} onSearch={setHeroSearch} />
          <HeroSponsors />
        </div>
        <AdSlot slot="home_top" className="pf-ad-slot-home" />
        <TopFirmsPreview />
        <FirmsSection externalSearch={heroSearch} />
        <ChallengeCompare />
        <CompareSection />
        <ReviewsSection />
        <PayoutTracker />
        <ScamDetector />
        <PassCalculator />
        <EconomicCalendar />
        <PropFirmTV />
        <UnlistedFirms />
        <AwardsSection />
        <BlogSection />
        <CommunitySection />
        <ChampionshipSection />
        <WhySection />
        <Footer onNavTo={scrollToSection} onOpenAI={() => setAiOpen(true)} />
      </div>
      <SmartAiFinder isOpen={smartFinderOpen} onClose={() => setSmartFinderOpen(false)} />
      <AiAssistant isOpen={aiOpen} onClose={() => setAiOpen(false)} onOpen={() => setAiOpen(true)} />
      <div id="toast"></div>
    </>
  );
}

const TOOLS = { position: PositionSizeTool, drawdown: DrawdownTool, finder: FinderTool };

function PublicRouteAnalytics() {
  const [location] = useLocation();
  const previousPathRef = useRef<string | null>(null);

  useEffect(() => {
    analytics.initialize();
  }, []);

  useEffect(() => {
    if (!location) return;

    const nextPath = location.split('?')[0].split('#')[0] || '/';
    const previousPath = previousPathRef.current ?? analytics.getPreviousPagePath();

    if (previousPathRef.current === nextPath) {
      return;
    }

    previousPathRef.current = nextPath;
    analytics.pageView(nextPath, { source_page: previousPath || '/' });
  }, [location]);

  return null;
}

function App() {
  if (CURRENT_PLATFORM === 'terminal') {
    return (
      <Router>
        <PublicRouteAnalytics />
        <Switch>
          <Route component={TerminalPage} />
        </Switch>
        <CookieConsent />
      </Router>
    );
  }

  return (
    <Router>
      <PublicRouteAnalytics />
      <Switch>
        <Route path={PUBLIC_SITE_PATHS.seoDashboard} component={SeoDashboard} />
        <Route path={PUBLIC_SITE_PATHS.blogPost} component={BlogPostPage} />
        <Route path={PUBLIC_SITE_PATHS.blog} component={BlogListPage} />
        <Route path={PUBLIC_SITE_PATHS.challengeDetail} component={ChallengeDetailPage} />
        <Route path={PUBLIC_SITE_PATHS.challenges} component={ChallengeDirectoryPage} />
        <Route path={PUBLIC_SITE_PATHS.compareChallenges} component={ChallengeSizeComparePage} />
        {[...guidePages, ...hindiPages].map((page) => <Route key={page.path} path={page.path}><GuidePage page={page} /></Route>)}
        <Route path={REPORT_PATH}><GuidePage page={buildFeesReport()} /></Route>
        {toolPages.map((page) => {
          const Tool = TOOLS[page.tool];
          return <Route key={page.path} path={page.path}><GuidePage page={page}><Tool /></GuidePage></Route>;
        })}
        <Route path={PUBLIC_SITE_PATHS.compare} component={ComparePage} />
        <Route path={PUBLIC_SITE_PATHS.cheapestFirms} component={CheapestPropFirmsPage} />
        <Route path={PUBLIC_SITE_PATHS.indiaFirms} component={IndiaPropFirmsPage} />
        <Route path={PUBLIC_SITE_PATHS.reviews} component={ReviewsPolicyPage} />
        <Route path={PUBLIC_SITE_PATHS.about}><InfoContentPage page={getAboutPage()} /></Route>
        <Route path={PUBLIC_SITE_PATHS.contact} component={ContactPage} />
        <Route path={PUBLIC_SITE_PATHS.advertise} component={AdvertisePage} />
        <Route path={PUBLIC_SITE_PATHS.privacy}>
          <InfoContentPage
            page={INFO_PAGES.privacy}
            sectionExtras={{ cookies: <div className="pf-detail-actions"><CookieSettingsLink className="btn btn-o" /></div> }}
          />
        </Route>
        <Route path={PUBLIC_SITE_PATHS.terms}><InfoContentPage page={INFO_PAGES.terms} /></Route>
        <Route path={PUBLIC_SITE_PATHS.disclaimer}><InfoContentPage page={INFO_PAGES.disclaimer} /></Route>
        <Route path={PUBLIC_SITE_PATHS.firms} component={FirmDirectoryPage} />
        <Route path={PUBLIC_SITE_PATHS.firmDetail} component={FirmDetailPage} />
        <Route path={PUBLIC_SITE_PATHS.home} component={HomePage} />
        <Route path={PUBLIC_SITE_PATHS.notFound}>
          <NotFound />
        </Route>
      </Switch>
      <CookieConsent />
    </Router>
  );
}

export default App;
