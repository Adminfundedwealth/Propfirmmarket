import { useEffect, useRef } from 'react';
import { Router, Route, Switch, useLocation } from 'wouter';
import { BlogListPage } from './pages/BlogListPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { ChallengeDirectoryPage } from './pages/ChallengeDirectoryPage';
import { ChallengeDetailPage } from './pages/ChallengeDetailPage';
import { ComparePage } from './pages/ComparePage';
import { FirmDirectoryPage } from './pages/FirmDirectoryPage';
import { FirmDetailPage } from './pages/FirmDetailPage';
import NotFound from './pages/not-found';
import { SeoDashboard } from './pages/SeoDashboard';
import { TerminalPage } from './pages/TerminalPage';
import { HomePage } from './pages/HomePage';
import { ToolsPage } from './pages/ToolsPage';
import { PUBLIC_SITE_PATHS } from './lib/publicSite';
import { ReviewsPolicyPage } from './components/ReviewsSection';
import { CURRENT_PLATFORM } from './utils/ecosystem';
import { analytics } from './lib/analytics';
import './index.css';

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
        <Route path={PUBLIC_SITE_PATHS.compare} component={ComparePage} />
        <Route path={PUBLIC_SITE_PATHS.reviews} component={ReviewsPolicyPage} />
        <Route path={PUBLIC_SITE_PATHS.firms} component={FirmDirectoryPage} />
        <Route path={PUBLIC_SITE_PATHS.firmDetail} component={FirmDetailPage} />
        <Route path={PUBLIC_SITE_PATHS.tools} component={ToolsPage} />
        <Route path={PUBLIC_SITE_PATHS.home} component={HomePage} />
        <Route path={PUBLIC_SITE_PATHS.notFound}>
          <NotFound />
        </Route>
      </Switch>
    </Router>
  );
}

export default App;
