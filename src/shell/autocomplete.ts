import { THEME_IDS } from '@/types/theme';
import type { SiteData } from '@/types/site';

export const PRIMARY_COMMANDS = [
  'help',
  'whoami',
  'neofetch',
  'resume',
  'cv',
  'gh',
  'calendar',
  'git log',
  'repos',
  'blog',
  'langs',
  'grep',
  'ls',
  'cd',
  'cat',
  'tree',
  'pwd',
  'theme',
  'open',
  'date',
  'uname',
  'echo',
  'clear',
  'reset',
] as const;

const FILES = ['README.md', 'resume.md', 'profile.ts', 'stats.json', '.zshrc'];
const DIRS = ['~', '~/repos', '~/blog', 'repos', 'blog'];
const OPEN_TARGETS = ['github', 'blog', 'x', 'twitter'];

export interface CompletionResult {
  suggestion: string; // full completed line for inline ghost display
  matches: string[]; // candidate list when user hits Tab
}

export function getAutocomplete(input: string, data: SiteData): CompletionResult {
  const trimmedStart = input.trimStart();
  if (!trimmedStart) {
    return { suggestion: '', matches: [] };
  }

  const lower = trimmedStart.toLowerCase();
  const hasSpace = /\s/.test(trimmedStart);

  // Command-level completion (including two-word commands like `git log`)
  if (!hasSpace || lower.startsWith('git ')) {
    const candidates = PRIMARY_COMMANDS.filter((cmd) => cmd.startsWith(lower));
    if (candidates.length === 0) return { suggestion: '', matches: [] };
    return {
      suggestion: candidates[0],
      matches: candidates,
    };
  }

  const parts = trimmedStart.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const endsWithSpace = /\s$/.test(input);
  const currentArg = endsWithSpace ? '' : parts[parts.length - 1];
  const prefix = endsWithSpace ? trimmedStart : trimmedStart.slice(0, trimmedStart.length - currentArg.length);

  let pool: string[] = [];
  if (cmd === 'theme') {
    pool = [...THEME_IDS];
  } else if (cmd === 'cat') {
    pool = FILES;
  } else if (cmd === 'cd') {
    pool = DIRS;
  } else if (cmd === 'ls' || cmd === 'll') {
    pool = [...DIRS, '-la'];
  } else if (cmd === 'open') {
    pool = [...OPEN_TARGETS, ...data.repos.map((r) => r.name)];
  } else if (cmd === 'gh' || cmd === 'calendar') {
    pool = ['--monthly', '--grid', '--stats'];
  } else if (cmd === 'resume' || cmd === 'cv') {
    pool = ['--print', '--md'];
  } else if (cmd === 'repos' || cmd === 'projects') {
    pool = ['--sort=stars', '--sort=updated', '--sort=name', ...data.languages.map((l) => `--lang=${l.name}`)];
  } else {
    return { suggestion: '', matches: [] };
  }

  const matches = pool.filter((item) => item.toLowerCase().startsWith(currentArg.toLowerCase()));
  if (matches.length === 0) return { suggestion: '', matches: [] };

  return {
    suggestion: `${prefix}${matches[0]}`,
    matches,
  };
}
