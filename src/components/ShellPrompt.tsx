import React, { useMemo, useRef, useState } from 'react';
import { profile } from '../../config/profile';
import type { SiteData } from '@/types/site';
import type { VfsPath } from '@/shell/vfs';
import { getAutocomplete } from '@/shell/autocomplete';

interface ShellPromptProps {
  cwd: VfsPath;
  data: SiteData;
  history: string[];
  inputRef: React.RefObject<HTMLInputElement | null>;
  onExecute: (command: string) => void;
  onInterrupt: (rawInput: string) => void;
  onClear: () => void;
}

const QUICK_COMMANDS = [
  'help',
  'whoami',
  'gh --monthly',
  'git log',
  'repos --sort=stars',
  'tree',
  'theme',
  'cat stats.json',
  'reset',
];

export const ShellPrompt: React.FC<ShellPromptProps> = ({
  cwd,
  data,
  history,
  inputRef,
  onExecute,
  onInterrupt,
  onClear,
}) => {
  const [value, setValue] = useState('');
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [tabHints, setTabHints] = useState<string[]>([]);
  const draftRef = useRef('');

  const completion = useMemo(() => getAutocomplete(value, data), [value, data]);

  // Ghost text suffix only shows when suggestion strictly extends the current value
  const ghostSuffix = useMemo(() => {
    if (!value || !completion.suggestion) return '';
    if (completion.suggestion.toLowerCase().startsWith(value.toLowerCase())) {
      return completion.suggestion.slice(value.length);
    }
    return '';
  }, [value, completion.suggestion]);

  const submit = (raw: string) => {
    setValue('');
    setHistoryIdx(-1);
    setTabHints([]);
    draftRef.current = '';
    onExecute(raw);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Ctrl+L -> Clear screen
    if (event.ctrlKey && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      setTabHints([]);
      onClear();
      return;
    }

    // Ctrl+C -> Interrupt line
    if (event.ctrlKey && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      onInterrupt(value);
      setValue('');
      setHistoryIdx(-1);
      setTabHints([]);
      return;
    }

    // Ctrl+U -> Clear current input
    if (event.ctrlKey && event.key.toLowerCase() === 'u') {
      event.preventDefault();
      setValue('');
      setTabHints([]);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      submit(value);
      return;
    }

    // Tab -> accept suggestion or show candidate list
    if (event.key === 'Tab') {
      event.preventDefault();
      if (completion.suggestion && completion.suggestion.toLowerCase() !== value.toLowerCase()) {
        setValue(completion.suggestion);
        setTabHints(completion.matches.length > 1 ? completion.matches : []);
      } else if (completion.matches.length > 1) {
        setTabHints(completion.matches);
      }
      return;
    }

    // ArrowRight at end of input accepts inline zsh autosuggestion
    if (
      event.key === 'ArrowRight' &&
      ghostSuffix &&
      event.currentTarget.selectionStart === value.length
    ) {
      event.preventDefault();
      setValue(completion.suggestion);
      setTabHints([]);
      return;
    }

    // History Up
    if (event.key === 'ArrowUp') {
      if (history.length === 0) return;
      event.preventDefault();
      if (historyIdx === -1) {
        draftRef.current = value;
      }
      const nextIdx = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(nextIdx);
      setValue(history[history.length - 1 - nextIdx]);
      setTabHints([]);
      return;
    }

    // History Down
    if (event.key === 'ArrowDown') {
      if (historyIdx === -1) return;
      event.preventDefault();
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      if (nextIdx === -1) {
        setValue(draftRef.current);
      } else {
        setValue(history[history.length - 1 - nextIdx]);
      }
      setTabHints([]);
      return;
    }

    if (tabHints.length > 0) {
      setTabHints([]);
    }
  };

  return (
    <div className="shell-dock">
      <div
        className="shell-input-row"
        onClick={() => inputRef.current?.focus()}
      >
        <span className="prompt-user">
          {profile.handle}@{profile.host}
        </span>
        <span className="prompt-sep">:</span>
        <span className="prompt-cwd">{cwd}</span>
        <span className="prompt-sigil">$</span>

        <div className="shell-input-box">
          {ghostSuffix && (
            <div className="shell-ghost-layer" aria-hidden="true">
              <span className="shell-ghost-typed">{value}</span>
              <span className="shell-ghost-suffix">{ghostSuffix}</span>
            </div>
          )}
          <input
            ref={inputRef}
            type="text"
            className="shell-input"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setHistoryIdx(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="输入命令试试（如 help, theme autumn, grep mojian, tree）... 按 Tab 补全"
            aria-label="Interactive terminal command input"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
        </div>
      </div>

      {tabHints.length > 1 && (
        <div className="shell-tab-hints" aria-live="polite">
          <span>candidates:</span>
          {tabHints.map((hint) => (
            <button
              key={hint}
              type="button"
              onClick={() => {
                const parts = value.trimStart().split(/\s+/);
                const next = parts.length > 1 ? `${parts[0]} ${hint}` : hint;
                setValue(next);
                setTabHints([]);
                inputRef.current?.focus();
              }}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--accent-pine)',
                cursor: 'pointer',
                padding: '0 3px',
              }}
            >
              {hint}
            </button>
          ))}
        </div>
      )}

      <div className="quick-chips" aria-label="Quick commands">
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            className="quick-chip"
            onClick={() => submit(cmd)}
          >
            {cmd}
          </button>
        ))}
      </div>
    </div>
  );
};
