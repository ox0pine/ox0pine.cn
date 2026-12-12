import React, { useEffect, useMemo, useRef, useState } from 'react';
import { profile } from '../../config/profile';
import type { SiteData } from '@/types/site';
import { THEMES, type ThemeId } from '@/types/theme';

interface CommandPaletteProps {
  open: boolean;
  data: SiteData;
  onClose: () => void;
  onRunCommand: (cmd: string) => void;
  onSelectTheme: (theme: ThemeId) => void;
}

interface PaletteItem {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  keywords: string;
  action: () => void;
}

function fuzzyScore(text: string, query: string): number {
  if (!query) return 1;
  const t = text.toLowerCase();
  const q = query.toLowerCase();
  if (t.includes(q)) return 100 - t.indexOf(q);

  let qi = 0;
  let score = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti += 1) {
    if (t[ti] === q[qi]) {
      score += 5;
      qi += 1;
    }
  }
  return qi === q.length ? score : 0;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  data,
  onClose,
  onRunCommand,
  onSelectTheme,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [
      {
        id: 'cmd-resume',
        title: 'resume / cv',
        subtitle: '查看 AI 应用 / 全栈工程师简历（含 A4 PDF 打印与 Markdown 导出）',
        tag: 'resume',
        keywords: 'resume cv 简历 pdf print export',
        action: () => onRunCommand('resume'),
      },
      {
        id: 'cmd-resume-print',
        title: 'resume --print',
        subtitle: '直接打开 A4 简历打印 / 导出 PDF 对话框',
        tag: 'pdf',
        keywords: 'resume print pdf export 简历 打印 导出',
        action: () => onRunCommand('resume --print'),
      },
      {
        id: 'cmd-resume-md',
        title: 'cat resume.md',
        subtitle: '在终端中查看纯文本 Markdown 简历',
        tag: 'file',
        keywords: 'cat resume.md markdown 简历',
        action: () => onRunCommand('cat resume.md'),
      },
      {
        id: 'cmd-whoami',
        title: 'whoami / neofetch',
        subtitle: '查看个人名片、社交链接与站点概览',
        tag: 'cmd',
        keywords: 'whoami neofetch profile about',
        action: () => onRunCommand('whoami'),
      },
      {
        id: 'cmd-gh',
        title: 'gh contrib (Heatmap)',
        subtitle: `查看 ${data.contributions.total} 次年度 GitHub Commit 热力图`,
        tag: 'cmd',
        keywords: 'gh calendar commit heatmap streak contributions',
        action: () => onRunCommand('gh'),
      },
      {
        id: 'cmd-gh-monthly',
        title: 'gh --monthly',
        subtitle: '按月聚合的 GitHub 提交柱状图',
        tag: 'cmd',
        keywords: 'gh monthly bar chart stats',
        action: () => onRunCommand('gh --monthly'),
      },
      {
        id: 'cmd-gitlog',
        title: 'git log',
        subtitle: '查看近期公开仓库 Commit 记录',
        tag: 'cmd',
        keywords: 'git log commits recent activity',
        action: () => onRunCommand('git log'),
      },
      {
        id: 'cmd-tree',
        title: 'tree',
        subtitle: '以树状目录查看虚拟文件系统',
        tag: 'cmd',
        keywords: 'tree files ls directory',
        action: () => onRunCommand('tree'),
      },
      {
        id: 'cmd-stats',
        title: 'cat stats.json',
        subtitle: '以 JSON 格式查看所有 GitHub 指标',
        tag: 'file',
        keywords: 'cat stats json metrics',
        action: () => onRunCommand('cat stats.json'),
      },
      {
        id: 'cmd-reset',
        title: 'reset',
        subtitle: '恢复默认完整首屏视图',
        tag: 'cmd',
        keywords: 'reset clear restore default',
        action: () => onRunCommand('reset'),
      },
    ];

    for (const theme of THEMES) {
      list.push({
        id: `theme-${theme.id}`,
        title: `theme ${theme.id}`,
        subtitle: `${theme.label} — ${theme.description}`,
        tag: 'theme',
        keywords: `theme palette color ${theme.id} ${theme.label}`,
        action: () => onSelectTheme(theme.id),
      });
    }

    for (const repo of data.repos) {
      list.push({
        id: `repo-${repo.name}`,
        title: repo.name,
        subtitle: repo.description,
        tag: repo.language || 'repo',
        keywords: `repo github ${repo.name} ${repo.language || ''} ${repo.description}`,
        action: () => window.open(repo.href, '_blank', 'noopener,noreferrer'),
      });
    }

    for (const article of data.articles) {
      list.push({
        id: `blog-${article.href}`,
        title: article.title,
        subtitle: `${article.date} · ${profile.blogUrl}`,
        tag: 'blog',
        keywords: `blog post article ${article.title} ${article.date}`,
        action: () => window.open(article.href, '_blank', 'noopener,noreferrer'),
      });
    }

    return list;
  }, [data, onRunCommand, onSelectTheme]);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return items.slice(0, 12);
    return items
      .map((item) => ({
        item,
        score: Math.max(
          fuzzyScore(item.title, q) * 1.4,
          fuzzyScore(item.subtitle, q),
          fuzzyScore(item.keywords, q) * 0.8
        ),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((x) => x.item);
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIdx(0);
    window.setTimeout(() => inputRef.current?.focus(), 10);
  }, [open]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const triggerSelected = (item?: PaletteItem) => {
    if (!item) return;
    onClose();
    item.action();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIdx((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIdx((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      triggerSelected(filtered[selectedIdx]);
    }
  };

  return (
    <div
      className="palette-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="palette-modal">
        <div className="palette-search-bar">
          <span style={{ color: 'var(--accent-pine)', fontWeight: 700 }}>&gt;</span>
          <input
            ref={inputRef}
            type="text"
            className="palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="搜索命令、仓库、博客文章或切换配色主题..."
            aria-label="Search commands, repos, articles, and themes"
          />
          <kbd className="kbd">ESC</kbd>
        </div>

        <div className="palette-list" role="listbox">
          {filtered.length === 0 ? (
            <div style={{ padding: '18px 12px', color: 'var(--ink-muted)', fontSize: '12.5px' }}>
              No matching commands, repos, or articles.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === selectedIdx}
                data-selected={idx === selectedIdx ? 'true' : undefined}
                className="palette-item"
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => triggerSelected(item)}
              >
                <div className="palette-item-left">
                  <span className="palette-item-title">{item.title}</span>
                  <span className="palette-item-sub">{item.subtitle}</span>
                </div>
                <span className="palette-item-tag">{item.tag}</span>
              </button>
            ))
          )}
        </div>

        <div className="palette-foot">
          <span>↑↓ 导航 · Enter 执行</span>
          <span>
            {profile.handle}@{profile.host}
          </span>
        </div>
      </div>
    </div>
  );
};
