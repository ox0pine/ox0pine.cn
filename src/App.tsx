import React, { useCallback, useEffect, useRef, useState } from 'react';
import { profile } from '../config/profile';
import { siteData } from '../data/site-data';
import { useTheme } from '@/hooks/useTheme';
import { executeCommandLine, type SessionEntry } from '@/shell/executor';
import type { VfsPath } from '@/shell/vfs';
import type { ThemeId } from '@/types/theme';
import { TerminalChrome } from '@/components/TerminalChrome';
import { PromptLine } from '@/components/PromptLine';
import { ShellOutputRenderer } from '@/components/ShellOutputRenderer';
import { ShellPrompt } from '@/components/ShellPrompt';
import { CommandPalette } from '@/components/CommandPalette';
import { ResumeBlock } from '@/components/ResumeBlock';

function createInitialSession(): SessionEntry[] {
  return [
    {
      id: 'boot-whoami',
      command: 'neofetch',
      cwd: '~',
      output: { kind: 'whoami' },
      status: 'ok',
    },
    {
      id: 'boot-calendar',
      command: 'gh contrib --year',
      cwd: '~',
      output: { kind: 'calendar', initialView: 'grid' },
      status: 'ok',
    },
    {
      id: 'boot-gitlog',
      command: `git log --oneline -n ${siteData.commits.length}`,
      cwd: '~',
      output: { kind: 'gitlog' },
      status: 'ok',
    },
    {
      id: 'boot-repos',
      command: 'repos --sort=recent',
      cwd: '~',
      output: { kind: 'repos', initialSort: 'pushed' },
      status: 'ok',
    },
    {
      id: 'boot-blog',
      command: 'cat ~/blog/recent.md',
      cwd: '~',
      output: { kind: 'blog' },
      status: 'ok',
    },
  ];
}

export const App: React.FC = () => {
  const { theme, meta: themeMeta, setTheme, cycleTheme } = useTheme(profile.defaultTheme);
  const [cwd, setCwd] = useState<VfsPath>('~');
  const [entries, setEntries] = useState<SessionEntry[]>(() => createInitialSession());
  const [history, setHistory] = useState<string[]>([]);
  const [activeLanguage, setActiveLanguage] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const hasInteractedRef = useRef(false);

  // Sync document title with current working directory
  useEffect(() => {
    document.title = `${profile.handle}@${profile.host}: ${cwd} | ${profile.siteName}`;
  }, [cwd]);

  // Global keyboard shortcuts: Cmd/Ctrl+K for Command Palette, `/` to focus prompt
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !paletteOpen
      ) {
        const target = event.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable);
        if (!isEditable) {
          event.preventDefault();
          inputRef.current?.focus();
          inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  const scrollToBottom = useCallback(() => {
    if (!hasInteractedRef.current) return;
    window.requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }, []);

  const handleExecute = useCallback(
    (rawInput: string) => {
      const trimmed = rawInput.trim();
      hasInteractedRef.current = true;

      if (!trimmed) {
        setEntries((prev) => [
          ...prev,
          {
            id: `noop-${Date.now()}`,
            command: '',
            cwd,
            output: null,
            status: 'ok',
          },
        ]);
        scrollToBottom();
        return;
      }

      const result = executeCommandLine(trimmed, {
        cwd,
        theme,
        history,
        data: siteData,
      });

      setHistory((prev) => (prev[prev.length - 1] === trimmed ? prev : [...prev, trimmed]));
      setCwd(result.nextCwd);

      if (result.nextTheme) {
        setTheme(result.nextTheme);
      }
      if (result.openUrl) {
        window.open(result.openUrl, '_blank', 'noopener,noreferrer');
      }
      if (result.print) {
        window.setTimeout(() => window.print(), 80);
      }

      if (result.reset) {
        setActiveLanguage(null);
        setEntries(createInitialSession());
      } else if (result.clear) {
        setEntries(result.entries);
      } else {
        setEntries((prev) => [...prev, ...result.entries]);
      }

      scrollToBottom();
    },
    [cwd, theme, history, setTheme, scrollToBottom]
  );

  const handleInterrupt = useCallback(
    (rawInput: string) => {
      hasInteractedRef.current = true;
      setEntries((prev) => [
        ...prev,
        {
          id: `sigint-${Date.now()}`,
          command: rawInput,
          cwd,
          output: null,
          status: 'interrupted',
        },
      ]);
      scrollToBottom();
    },
    [cwd, scrollToBottom]
  );

  const handleClear = useCallback(() => {
    hasInteractedRef.current = true;
    setEntries([]);
  }, []);

  const handleSelectTheme = useCallback(
    (next: ThemeId, origin?: { x: number; y: number }) => {
      setTheme(next, origin);
    },
    [setTheme]
  );

  return (
    <>
      <div className="page-shell">
        <main className="terminal-window" aria-label={`${profile.siteName} Terminal Homepage`}>
        <TerminalChrome
          cwd={cwd}
          themeMeta={themeMeta}
          syncedAt={siteData.generatedAt}
          onCycleTheme={(origin) => cycleTheme(origin)}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenResume={() => handleExecute('resume')}
        />

        <div className="terminal-body">
          {entries.map((entry) => (
            <article key={entry.id} className="session-block">
              <PromptLine cwd={entry.cwd} command={entry.command} status={entry.status} />
              {entry.output && (
                <div className="block-output">
                  <ShellOutputRenderer
                    output={entry.output}
                    data={siteData}
                    currentTheme={theme}
                    activeLanguage={activeLanguage}
                    onSelectLanguage={setActiveLanguage}
                    onRunCommand={handleExecute}
                    onSelectTheme={handleSelectTheme}
                  />
                </div>
              )}
            </article>
          ))}

          <ShellPrompt
            cwd={cwd}
            data={siteData}
            history={history}
            inputRef={inputRef}
            onExecute={handleExecute}
            onInterrupt={handleInterrupt}
            onClear={handleClear}
          />
          <div ref={bottomRef} />
        </div>

        <footer className="terminal-footer">
          <span>
            <kbd className="kbd">/</kbd> focus · <kbd className="kbd">Tab</kbd> complete ·{' '}
            <kbd className="kbd">↑↓</kbd> history · <kbd className="kbd">⌘K</kbd> palette
          </span>
          <span>
            {profile.siteName} · auto-synced via{' '}
            <a
              href={`${profile.githubUrl}/${profile.handle}.cn`}
              target="_blank"
              rel="noopener noreferrer"
              className="spec-link"
            >
              GitHub Actions
            </a>
          </span>
        </footer>
      </main>

      <CommandPalette
        open={paletteOpen}
        data={siteData}
        onClose={() => setPaletteOpen(false)}
        onRunCommand={handleExecute}
        onSelectTheme={(next) => handleSelectTheme(next)}
      />
      </div>

      {/* Dedicated A4 Print-Only Resume Sheet */}
      <ResumeBlock data={siteData} printSheet />
    </>
  );
};

export default App;
