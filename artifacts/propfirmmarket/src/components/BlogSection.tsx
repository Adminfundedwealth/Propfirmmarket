import { useState } from 'react';
import { Link } from 'wouter';
import { blogGuides } from '@/lib/blogGuides';
import { formatVerified } from '@/lib/challengeData';

const CATEGORY_COLORS: Record<string, string> = { Guide: 'var(--g1)', Strategy: 'var(--cyan)', Beginner: 'var(--gold)', Payouts: 'var(--pink)', Comparison: 'var(--purple)' };

const cats = ['All', ...new Set(blogGuides.map((g) => g.category))];

export function BlogSection() {
  const [activeCategory, setActiveCategory] = useState('All');
  const visiblePosts = activeCategory === 'All' ? blogGuides.slice(0, 6) : blogGuides.filter((g) => g.category === activeCategory);

  return (
    <>
      <div className="sec-divider">
        <div className="sec-divider-line"></div>
        <span className="sec-divider-label">📚 Guides & Resources</span>
        <div className="sec-divider-line"></div>
      </div>
      <section className="blog-sec" id="blogSec">
        <div className="blog-hdr">
          <div>
            <h2 className="sec-title">📚 Free Guides & Resources</h2>
            <p className="sec-sub">Public explainers and comparison topics. Check current firm terms directly before making decisions.</p>
          </div>
          <div className="blog-cats">
            {cats.map(c => (
              <button key={c} className={`blog-cat-btn${activeCategory === c ? ' active' : ''}`} onClick={() => setActiveCategory(c)}>{c}</button>
            ))}
          </div>
        </div>

        <div className="blog-grid">
          {visiblePosts.map(p => (
            <article key={p.slug} className="blog-card">
              <div className="blog-emoji">{p.emoji}</div>
              <div className="blog-meta-top">
                <span className="blog-cat" style={{ color: CATEGORY_COLORS[p.category] }}>{p.category}</span>
                <span className="blog-date">{formatVerified(p.checked)}</span>
              </div>
              <h3 className="blog-title">{p.title}</h3>
              <p className="blog-excerpt">{p.description}</p>
              <div className="blog-tags">
                {p.tags.map(t => <span key={t} className="blog-tag">#{t}</span>)}
              </div>
              <div className="blog-footer">
                <span className="blog-read">{p.readTime} min read</span>
                <Link className="blog-read-btn" href={p.path}>Read guide →</Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
