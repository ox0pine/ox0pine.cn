import React from 'react';
import type { SiteData } from '@/types/site';

interface GrepBlockProps {
  query: string;
  data: SiteData;
}

interface GrepHit {
  source: string;
  title: string;
  detail?: string;
  href: string;
}

function highlightText(text: string, query: string): React.ReactNode {
  if (!query) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    part.toLowerCase() === query.toLowerCase() ? (
      <mark key={idx} className="grep-mark">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const GrepBlock: React.FC<GrepBlockProps> = ({ query, data }) => {
  const q = query.toLowerCase();
  const hits: GrepHit[] = [];

  for (const repo of data.repos) {
    if (
      repo.name.toLowerCase().includes(q) ||
      repo.description.toLowerCase().includes(q) ||
      (repo.language && repo.language.toLowerCase().includes(q))
    ) {
      hits.push({
        source: `~/repos/${repo.name}`,
        title: repo.name,
        detail: repo.description,
        href: repo.href,
      });
    }
  }

  for (const commit of data.commits) {
    if (
      commit.message.toLowerCase().includes(q) ||
      commit.repo.toLowerCase().includes(q) ||
      commit.sha.toLowerCase().includes(q)
    ) {
      hits.push({
        source: `git:${commit.repo}@${commit.sha}`,
        title: commit.message,
        detail: commit.date,
        href: commit.href,
      });
    }
  }

  if (hits.length === 0) {
    return (
      <p className="output-text output-text--muted">
        grep: no matches for &ldquo;{query}&rdquo; across repos or commits.
      </p>
    );
  }

  return (
    <div className="grep-list">
      {hits.map((hit, idx) => (
        <a
          key={`${hit.source}-${idx}`}
          href={hit.href}
          target="_blank"
          rel="noopener noreferrer"
          className="grep-row"
        >
          <span
            className="grep-source"
            style={{ color: 'var(--accent-pine)', overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {hit.source}
          </span>
          <span className="grep-title">
            {highlightText(hit.title, query)}
            {hit.detail && (
              <span
                style={{
                  display: 'block',
                  fontSize: '11.5px',
                  color: 'var(--ink-muted)',
                  marginTop: '2px',
                }}
              >
                {highlightText(hit.detail, query)}
              </span>
            )}
          </span>
          <span className="grep-arrow" aria-hidden="true">
            ↗
          </span>
        </a>
      ))}
    </div>
  );
};
