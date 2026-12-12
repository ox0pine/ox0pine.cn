import React, { useEffect, useState } from 'react';
import { profile } from '../../config/profile';
import type { VfsPath } from '@/shell/vfs';
import type { ThemeMeta } from '@/types/theme';

interface TerminalChromeProps {
  cwd: VfsPath;
  themeMeta: ThemeMeta;
  syncedAt: string;
  onCycleTheme: (origin: { x: number; y: number }) => void;
  onOpenPalette: () => void;
  onOpenResume: () => void;
}

function formatClock(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const TerminalChrome: React.FC<TerminalChromeProps> = ({
  cwd,
  themeMeta,
  syncedAt,
  onCycleTheme,
  onOpenPalette,
  onOpenResume,
}) => {
  const [clock, setClock] = useState(() => formatClock(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(formatClock(new Date()));
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleThemeClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onCycleTheme({
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  return (
    <header className="terminal-chrome">
      <div className="chrome-left">
        <div className="window-dots" aria-hidden="true">
          <span className="window-dot window-dot--close" />
          <span className="window-dot window-dot--min" />
          <span className="window-dot window-dot--max" />
        </div>
        <div className="chrome-title">
          <strong>
            {profile.handle}@{profile.host}
          </strong>
          <span>:</span>
          <span>{cwd}</span>
          <span style={{ opacity: 0.45 }}>—</span>
          <span>{profile.shell}</span>
        </div>
        <span className="chrome-pill-badge" title={`Last synced: ${syncedAt}`}>
          <span className="status-dot" aria-hidden="true" />
          <span>synced {syncedAt.slice(0, 10)}</span>
        </span>
      </div>

      <div className="chrome-right">
        <button
          type="button"
          className="chrome-btn"
          onClick={onOpenResume}
          title="查看个人简历（支持一键打印 A4 PDF）"
        >
          <span>resume</span>
        </button>

        <button
          type="button"
          className="chrome-btn"
          onClick={handleThemeClick}
          title={`切换配色主题（当前：${themeMeta.label}）`}
          aria-label={`Switch theme, current ${themeMeta.name}`}
        >
          <span>theme:{themeMeta.name}</span>
        </button>

        <button
          type="button"
          className="chrome-btn"
          onClick={onOpenPalette}
          title="打开命令面板 (⌘K / Ctrl+K)"
        >
          <span>palette</span>
          <kbd className="kbd">⌘K</kbd>
        </button>

        <span
          style={{
            fontSize: '11.5px',
            color: 'var(--ink-muted)',
            marginLeft: '2px',
          }}
          aria-label="Local time"
        >
          {clock}
        </span>
      </div>
    </header>
  );
};
