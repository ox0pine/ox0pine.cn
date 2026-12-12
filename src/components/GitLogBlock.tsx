import React from 'react';
import type { CommitItem } from '@/types/site';

interface GitLogBlockProps {
  commits: CommitItem[];
  limit?: number;
}

export const GitLogBlock: React.FC<GitLogBlockProps> = ({ commits, limit }) => {
  const visible = limit ? commits.slice(0, limit) : commits;

  if (visible.length === 0) {
    return <p className="output-text output-text--muted">No recent public commits available.</p>;
  }

  return (
    <div className="gitlog-list" role="list" aria-label="Recent Git commits">
      {visible.map((commit) => (
        <a
          key={`${commit.repo}-${commit.sha}`}
          href={commit.href}
          target="_blank"
          rel="noopener noreferrer"
          className="gitlog-row"
          role="listitem"
        >
          <span className="gitlog-rail" aria-hidden="true">
            *
          </span>
          <span className="gitlog-sha">{commit.sha}</span>
          <span className="gitlog-ref" title={`${commit.repo} (${commit.branch})`}>
            {commit.repo}
          </span>
          <span className="gitlog-msg" title={commit.message}>
            {commit.message}
          </span>
          <span className="gitlog-date">{commit.date}</span>
        </a>
      ))}
    </div>
  );
};
