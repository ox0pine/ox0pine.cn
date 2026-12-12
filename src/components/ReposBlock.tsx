import React, { useMemo, useState } from 'react';
import type { RepoItem } from '@/types/site';
import type { RepoSortMode } from '@/shell/executor';

interface ReposBlockProps {
  repos: RepoItem[];
  initialSort?: RepoSortMode;
  activeLanguage?: string | null;
  onClearLanguage?: () => void;
}

export const ReposBlock: React.FC<ReposBlockProps> = ({
  repos,
  initialSort = 'pushed',
  activeLanguage = null,
  onClearLanguage,
}) => {
  const [sortMode, setSortMode] = useState<RepoSortMode>(initialSort);

  const filteredAndSorted = useMemo(() => {
    const base = activeLanguage
      ? repos.filter((r) => r.language?.toLowerCase() === activeLanguage.toLowerCase())
      : repos;

    return [...base].sort((a, b) => {
      if (sortMode === 'stars') return b.stars - a.stars || b.pushedAt.localeCompare(a.pushedAt);
      if (sortMode === 'name') return a.name.localeCompare(b.name);
      return b.pushedAt.localeCompare(a.pushedAt);
    });
  }, [repos, sortMode, activeLanguage]);

  return (
    <div>
      <div className="section-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span>
            showing {filteredAndSorted.length} of {repos.length} public repos
          </span>
          {activeLanguage && (
            <button
              type="button"
              className="filter-pill"
              onClick={onClearLanguage}
              title="Clear language filter"
            >
              <span>lang:{activeLanguage}</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>

        <div className="seg-control" role="group" aria-label="Sort repositories">
          {(['pushed', 'stars', 'name'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className="seg-btn"
              aria-pressed={sortMode === mode}
              onClick={() => setSortMode(mode)}
            >
              {mode === 'pushed' ? 'recent' : mode}
            </button>
          ))}
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <p className="output-text output-text--muted">
          No repositories match filter lang:{activeLanguage}. Click the pill above to reset.
        </p>
      ) : (
        <div className="repos-grid">
          {filteredAndSorted.map((repo) => (
            <a
              key={repo.name}
              href={repo.href}
              target="_blank"
              rel="noopener noreferrer"
              className="repo-card"
            >
              <div>
                <div className="repo-card-top">
                  <span className="repo-name">{repo.name}</span>
                  <span className="repo-stars" aria-label={`${repo.stars} stars`}>
                    ★ {repo.stars}
                  </span>
                </div>
                <p className="repo-desc" style={{ marginTop: '5px' }}>
                  {repo.description}
                </p>
              </div>

              <div className="repo-card-meta">
                <span className="repo-lang">
                  {repo.language ? (
                    <>
                      <span
                        className="lang-dot"
                        style={{ backgroundColor: repo.languageColor }}
                        aria-hidden="true"
                      />
                      <span>{repo.language}</span>
                    </>
                  ) : (
                    <span>plain</span>
                  )}
                </span>
                <span>pushed {repo.pushedAt}</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};
