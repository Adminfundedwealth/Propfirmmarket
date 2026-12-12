import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Navbar } from '../components/Navbar';
import { PageMetadata } from '@/components/PageMetadata';
import { BlogListSchema } from '../components/SchemaMarkup';
import { analytics } from '@/lib/analytics';
import { BLOG_INTRO, BLOG_START_LINKS, BLOG_TITLE } from '@/lib/firmContent';

const API_BASE = '/api';

interface BlogSummary {
  id: number;
  title: string;
  slug: string;
  metaDescription: string;
  readTime: number;
  category: string;
  tags: string;
  views: number;
  publishedAt: string;
}

const CAT_COLORS: Record<string, string> = {
  Guide: 'var(--g1)', Comparison: 'var(--purple)', Strategy: 'var(--cyan)',
  Beginner: 'var(--gold)', Budget: 'var(--orange)', Payouts: 'var(--pink)',
};

const CAT_EMOJI: Record<string, string> = {
  Guide: '📚', Comparison: '⚖️', Strategy: '📈', Beginner: '🎓', Budget: '💰', Payouts: '💸',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function BlogListPage() {
  const [blogs, setBlogs] = useState<BlogSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [, navigate] = useLocation();

  useEffect(() => {
    fetchBlogs();
  }, []);

  useEffect(() => {
    if (!loading && blogs.length >= 0) {
      analytics.track('blog_view', {
        blog_slug: 'blog_list',
        page: '/blog',
        article_count: blogs.length,
      });
    }
  }, [loading, blogs.length]);

  async function fetchBlogs() {
    try {
      const res = await fetch(`${API_BASE}/blogs`);
      const data = await res.json() as { success: boolean; blogs: BlogSummary[] };
      if (data.success) setBlogs(data.blogs);
    } catch {
      setError('Could not load blogs. API may be starting up.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <PageMetadata
        title="Prop Trading Guides & News | PropFirmMarket"
        description="Read published prop trading guides, firm comparison notes, and practical funding strategy articles on PropFirmMarket."
        url="https://propfirmmarket.in/blog"
      />
      <BlogListSchema />
      <Navbar onNavTo={() => navigate('/')} onOpenAI={() => {}} onOpenSmartFinder={() => {}} />

      <div className="blog-list-page">
        <div className="blp-header">
          <div>
            <div className="blp-eyebrow">📝 GUIDES</div>
            <h1 className="blp-title">{BLOG_TITLE}</h1>
            {BLOG_INTRO.map((text) => <p className="blp-sub" key={text}>{text}</p>)}
            <ul className="blp-sub" style={{ paddingLeft: '1.25rem', marginTop: 12 }}>
              {BLOG_START_LINKS.map((item) => (
                <li key={item.href}><a href={item.href}>{item.label}</a>: {item.text}</li>
              ))}
            </ul>
          </div>
        </div>

        {error && (
          <div className="blp-error">⚠️ {error}</div>
        )}

        {loading && (
          <div className="blp-loading">
            <div className="blp-spinner" />
            <span>Loading blog posts...</span>
          </div>
        )}

        {!loading && blogs.length === 0 && !error && (
          <div className="blp-empty">
            <div style={{ fontSize: 48, marginBottom: 16 }}>📝</div>
            <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>No posts yet</div>
            <div style={{ color: 'var(--t2)', marginBottom: 24 }}>New guides are on the way. Meanwhile, browse the <a href="/firms">prop firm directory</a>.</div>
          </div>
        )}

        <div className="blp-grid">
          {blogs.map(blog => {
            const tags: string[] = (() => { try { return JSON.parse(blog.tags); } catch { return []; } })();
            return (
              <article
                key={blog.id}
                className="blp-card"
                onClick={() => navigate(`/blog/${blog.slug}`)}
              >
                <div className="blp-card-top">
                  <span className="blp-cat" style={{ color: CAT_COLORS[blog.category] || 'var(--g1)', background: (CAT_COLORS[blog.category] || 'var(--g1)') + '18' }}>
                    {CAT_EMOJI[blog.category] || '📄'} {blog.category}
                  </span>
                  <span className="blp-date">{formatDate(blog.publishedAt)}</span>
                </div>
                <h2 className="blp-card-title">{blog.title}</h2>
                <p className="blp-card-excerpt">{blog.metaDescription}</p>
                <div className="blp-card-tags">
                  {tags.slice(0, 3).map(t => (
                    <span key={t} className="blp-tag">{t}</span>
                  ))}
                </div>
                <div className="blp-card-meta">
                  <span>⏱ {blog.readTime} min read</span>
                  <span>👁 {blog.views.toLocaleString()} views</span>
                  <span className="blp-read-link">Read article →</span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
