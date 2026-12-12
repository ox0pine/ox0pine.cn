import React from 'react';
import { profile } from '../../config/profile';
import type { SiteData } from '@/types/site';

interface WhoamiBlockProps {
  data: SiteData;
}

const SWATCH_VARS = [
  'var(--ink-primary)',
  'var(--accent-pine)',
  'var(--accent-amber)',
  'var(--accent-blue)',
  'var(--accent-purple)',
  'var(--accent-red)',
  'var(--ink-muted)',
  'var(--border-strong)',
];

export const WhoamiBlock: React.FC<WhoamiBlockProps> = ({ data }) => {
  const { github, contributions } = data;

  return (
    <section className="neofetch-grid" aria-label="Profile overview">
      <div className="neofetch-visual">
        <pre className="ascii-crest" aria-hidden="true">
          {`      /\\      \n`}
          {`     /  \\     \n`}
          {`    / /\\ \\    \n`}
          {`   /  /\\  \\   \n`}
          {`  /__/  \\__\\  \n`}
          <span className="ascii-crest-accent">{`     ||||     \n`}</span>
          <span className="ascii-crest-accent">{`  ~~~||||~~~  `}</span>
        </pre>

        <div className="avatar-frame">
          <img
            src={profile.faviconPath}
            alt={profile.author}
            className="avatar-img"
            width={22}
            height={22}
            loading="eager"
          />
          <span>@{profile.handle}</span>
        </div>
      </div>

      <div className="neofetch-info">
        <div className="neofetch-header">
          <span className="neofetch-title">{profile.siteName}</span>
          <span className="neofetch-handle">
            {profile.handle}@{profile.host}
          </span>
        </div>

        <p className="neofetch-intro">
          {profile.intro}
          {github.bio && github.bio !== profile.intro ? ` ·「${github.bio}」` : ''}
        </p>

        <div className="spec-table">
          <div className="spec-row">
            <span className="spec-key">github</span>
            <span className="spec-val">
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="spec-link"
              >
                github.com/{profile.handle}
              </a>
            </span>
          </div>

          <div className="spec-row">
            <span className="spec-key">blog</span>
            <span className="spec-val">
              <a
                href={profile.blogUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="spec-link"
              >
                blog.ox0pine.cn
              </a>
            </span>
          </div>

          <div className="spec-row">
            <span className="spec-key">x / tw</span>
            <span className="spec-val">
              <a
                href={profile.twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="spec-link"
              >
                x.com/{profile.handle}
              </a>
            </span>
          </div>

          <div className="spec-row">
            <span className="spec-key">stats</span>
            <span className="spec-val">
              {github.publicRepos} repos · ★ {github.totalStars} · {github.followers} followers
            </span>
          </div>

          <div className="spec-row">
            <span className="spec-key">commits</span>
            <span className="spec-val">
              {contributions.total.toLocaleString()} / yr · best streak {contributions.longestStreak}d
            </span>
          </div>

          <div className="spec-row">
            <span className="spec-key">stack</span>
            <span className="spec-val">
              {data.languages
                .slice(0, 3)
                .map((l) => l.name)
                .join(' / ') || 'TypeScript / Go'}
            </span>
          </div>
        </div>

        <div className="palette-bar" aria-hidden="true">
          {SWATCH_VARS.map((colorVar) => (
            <span
              key={colorVar}
              className="palette-swatch"
              style={{ backgroundColor: colorVar }}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
