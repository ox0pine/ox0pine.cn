import React from 'react';
import type { SiteData } from '@/types/site';
import type { TerminalOutputNode } from '@/shell/executor';
import { THEMES, type ThemeId } from '@/types/theme';
import { WhoamiBlock } from './WhoamiBlock';
import { ContributionCalendar } from './ContributionCalendar';
import { GitLogBlock } from './GitLogBlock';
import { ReposBlock } from './ReposBlock';
import { BlogBlock } from './BlogBlock';
import { GrepBlock } from './GrepBlock';
import { ResumeBlock } from './ResumeBlock';

interface ShellOutputRendererProps {
  output: TerminalOutputNode;
  data: SiteData;
  currentTheme: ThemeId;
  activeLanguage: string | null;
  onSelectLanguage: (lang: string | null) => void;
  onRunCommand: (cmd: string) => void;
  onSelectTheme: (theme: ThemeId, origin?: { x: number; y: number }) => void;
}

const HELP_ITEMS: ReadonlyArray<{ cmd: string; desc: string }> = [
  { cmd: 'whoami', desc: '个人名片与站点概览（neofetch）' },
  { cmd: 'resume', desc: 'AI 应用 / 全栈工程师简历（支持一键导出 A4 PDF）' },
  { cmd: 'cat resume.md', desc: '查看纯文本 Markdown 格式简历' },
  { cmd: 'gh', desc: '52 周 GitHub Commit 热力图与连续统计' },
  { cmd: 'gh --monthly', desc: '按月聚合的提交柱状图视图' },
  { cmd: 'git log', desc: '近期公开仓库 Commit 提交记录' },
  { cmd: 'repos', desc: '公开项目仓库列表（支持排序与语言筛选）' },
  { cmd: 'blog', desc: '同步自 blog.ox0pine.cn 的最新文章' },
  { cmd: 'grep mojian', desc: '全文搜索仓库、提交记录与文章' },
  { cmd: 'ls -la', desc: '浏览虚拟文件系统（~, ~/repos, ~/blog）' },
  { cmd: 'tree', desc: '以目录树展示站点结构' },
  { cmd: 'cat README.md', desc: '读取虚拟文件（README.md / resume.md / stats.json）' },
  { cmd: 'theme', desc: '查看并切换终端配色方案（支持 View Transition）' },
  { cmd: 'open github', desc: '新标签打开 github / blog / x / 任意仓库名' },
  { cmd: 'clear / reset', desc: '清屏或恢复完整首屏仪表盘' },
];

export const ShellOutputRenderer: React.FC<ShellOutputRendererProps> = ({
  output,
  data,
  currentTheme,
  activeLanguage,
  onSelectLanguage,
  onRunCommand,
  onSelectTheme,
}) => {
  switch (output.kind) {
    case 'whoami':
      return <WhoamiBlock data={data} />;

    case 'resume':
      return <ResumeBlock data={data} />;

    case 'calendar':
      return (
        <ContributionCalendar
          calendar={data.contributions}
          languages={data.languages}
          initialView={output.initialView}
          activeLanguage={activeLanguage}
          onSelectLanguage={onSelectLanguage}
        />
      );

    case 'gitlog':
      return <GitLogBlock commits={data.commits} limit={output.limit} />;

    case 'repos':
      return (
        <ReposBlock
          repos={data.repos}
          initialSort={output.initialSort}
          activeLanguage={output.initialLang ?? activeLanguage}
          onClearLanguage={() => onSelectLanguage(null)}
        />
      );

    case 'blog':
      return <BlogBlock articles={data.articles} />;

    case 'langs':
      return (
        <div className="calendar-panel">
          <div className="lang-section" style={{ borderTop: 'none' }}>
            <div className="lang-track">
              {data.languages.map((lang) => (
                <button
                  key={lang.name}
                  type="button"
                  className="lang-segment"
                  style={{ width: `${lang.percentage}%`, backgroundColor: lang.color }}
                  title={`${lang.name}: ${lang.percentage}%`}
                  onClick={() => onSelectLanguage(activeLanguage === lang.name ? null : lang.name)}
                />
              ))}
            </div>
            <div className="lang-legend">
              {data.languages.map((lang) => (
                <button
                  key={lang.name}
                  type="button"
                  className="lang-chip"
                  aria-pressed={activeLanguage === lang.name}
                  onClick={() => onSelectLanguage(activeLanguage === lang.name ? null : lang.name)}
                >
                  <span className="lang-dot" style={{ backgroundColor: lang.color }} />
                  <span>{lang.name}</span>
                  <span className="lang-pct">
                    {lang.percentage}% ({lang.count} repos)
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );

    case 'grep':
      return <GrepBlock query={output.query} data={data} />;

    case 'ls':
      return (
        <div className="ls-table">
          {output.entries.map((entry) => {
            const nameClass =
              entry.type === 'dir'
                ? 'ls-name--dir'
                : entry.type === 'link'
                  ? 'ls-name--link'
                  : 'ls-name--file';

            const content = (
              <>
                <span className="ls-perm">{entry.permissions}</span>
                <span className="ls-size">{entry.size}</span>
                <span className="ls-date">{entry.date}</span>
                <span className={nameClass}>{entry.name}</span>
                <span className="ls-desc">{entry.description || ''}</span>
              </>
            );

            if (entry.href) {
              return (
                <a
                  key={entry.name}
                  href={entry.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ls-row"
                >
                  {content}
                </a>
              );
            }

            return (
              <div key={entry.name} className="ls-row">
                {content}
              </div>
            );
          })}
        </div>
      );

    case 'cat':
      return (
        <pre className="code-frame" aria-label={`File content of ${output.filename}`}>
          {output.content}
        </pre>
      );

    case 'tree':
      return <pre className="code-frame">{output.lines.join('\n')}</pre>;

    case 'help':
      return (
        <div className="help-grid">
          {HELP_ITEMS.map((item) => (
            <div key={item.cmd} className="help-row">
              <button
                type="button"
                className="help-cmd-btn"
                onClick={() => onRunCommand(item.cmd)}
              >
                {item.cmd}
              </button>
              <span className="help-desc">{item.desc}</span>
            </div>
          ))}
        </div>
      );

    case 'theme-list':
      return (
        <div className="theme-cards">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className="theme-card-btn"
              aria-pressed={currentTheme === t.id}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onSelectTheme(t.id, {
                  x: Math.round(rect.left + rect.width / 2),
                  y: Math.round(rect.top + rect.height / 2),
                });
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '12.5px' }}>
                  {t.id}{' '}
                  <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>({t.label})</span>
                </div>
                <div
                  style={{
                    fontSize: '11.5px',
                    color: 'var(--ink-secondary)',
                    marginTop: '2px',
                  }}
                >
                  {t.description}
                </div>
              </div>
              <span
                style={{
                  width: '14px',
                  height: '14px',
                  borderRadius: '50%',
                  backgroundColor: t.themeColor,
                  border: '1px solid var(--border-strong)',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      );

    case 'text': {
      const toneClass =
        output.tone && output.tone !== 'default' ? `output-text--${output.tone}` : '';
      return <pre className={`output-text ${toneClass}`}>{output.lines.join('\n')}</pre>;
    }

    case 'error':
      return (
        <div className="output-error" role="alert">
          <div className="output-error-msg">{output.message}</div>
          {output.hint && <div className="output-error-hint">{output.hint}</div>}
        </div>
      );
  }
};
