import { useState, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { Navbar } from '../components/Navbar';
import { PageMetadata } from '@/components/PageMetadata';
import { BlogListSchema } from '../components/SchemaMarkup';
import { analytics } from '@/lib/analytics';
import { blogGuides, getBlogGuide } from '@/lib/blogGuides';
import { BLOG_INTRO, BLOG_START_LINKS, BLOG_TITLE } from '@/lib/firmContent';

const API_BASE = '/api';

interface BlogSummary {
  title: string;
  slug: string;
  metaDescription: string;
  readTime: number;
  category: string;
  tags: string;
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

const GUIDES: BlogSummary[] = blogGuides.map((g) => ({
  title: g.title,
  slug: g.slug,
  metaDescription: g.description,
  readTime: g.readTime,
  category: g.category,
  tags: JSON.stringify(g.tags),
  publishedAt: g.published,
}));

export function BlogListPage() {
  const [posts, setPosts] = useState<BlogSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const blogs = [...GUIDES, ...posts];
  const [, navigate] = useLocation();

  useEffect(() => {
    fetchBlogs();
  }, []);

  useEffect(() => {
    if (!loading) {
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
      if (data.success) setPosts(data.blogs.filter((b) => !getBlogGuide(b.slug)));
    } catch {
      // The guides are already on the page, so a failed request only hides database posts.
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

        <div className="blp-grid">
          {blogs.map(blog => {
            const tags: string[] = (() => { try { return JSON.parse(blog.tags); } catch { return []; } })();
            return (
              <article
                key={blog.slug}
                className="blp-card"
                onClick={() => navigate(`/blog/${blog.slug}`)}
              >
                <div className="blp-card-top">
                  <span className="blp-cat" style={{ color: CAT_COLORS[blog.category] || 'var(--g1)', background: (CAT_COLORS[blog.category] || 'var(--g1)') + '18' }}>
                    {CAT_EMOJI[blog.category] || '📄'} {blog.category}
                  </span>
                  <span className="blp-date">{formatDate(blog.publishedAt)}</span>
                </div>
                <h2 className="blp-card-title"><Link href={`/blog/${blog.slug}`} onClick={(e) => e.stopPropagation()}>{blog.title}</Link></h2>
                <p className="blp-card-excerpt">{blog.metaDescription}</p>
                <div className="blp-card-tags">
                  {tags.slice(0, 3).map(t => (
                    <span key={t} className="blp-tag">{t}</span>
                  ))}
                </div>
                <div className="blp-card-meta">
                  <span>⏱ {blog.readTime} min read</span>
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
