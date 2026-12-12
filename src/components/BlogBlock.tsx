import React from 'react';
import type { ArticleItem } from '@/types/site';

interface BlogBlockProps {
  articles: ArticleItem[];
}

export const BlogBlock: React.FC<BlogBlockProps> = ({ articles }) => {
  if (articles.length === 0) {
    return <p className="output-text output-text--muted">No blog posts synced yet.</p>;
  }

  return (
    <div className="blog-list" role="list" aria-label="Recent blog posts">
      {articles.map((article) => (
        <a
          key={article.href}
          href={article.href}
          target="_blank"
          rel="noopener noreferrer"
          className="blog-row"
          role="listitem"
        >
          <span className="blog-date">{article.date}</span>
          <span className="blog-title">{article.title}</span>
          <span className="blog-arrow" aria-hidden="true">
            ↗
          </span>
        </a>
      ))}
    </div>
  );
};
