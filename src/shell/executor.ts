import { profile } from '../../config/profile';
import type { SiteData } from '@/types/site';
import { isValidTheme, THEMES, type ThemeId } from '@/types/theme';
import { parseCommand, splitCommandChain } from './parser';
import {
  buildTreeLines,
  isDirectory,
  listDirectory,
  readVirtualFile,
  resolvePath,
  type VfsEntry,
  type VfsPath,
} from './vfs';

export type CalendarViewMode = 'grid' | 'monthly';
export type RepoSortMode = 'pushed' | 'stars' | 'name';

export type TerminalOutputNode =
  | { kind: 'whoami' }
  | { kind: 'resume' }
  | { kind: 'calendar'; initialView?: CalendarViewMode }
  | { kind: 'gitlog'; limit?: number }
  | { kind: 'repos'; initialSort?: RepoSortMode; initialLang?: string | null }
  | { kind: 'blog' }
  | { kind: 'langs' }
  | { kind: 'grep'; query: string }
  | { kind: 'ls'; path: VfsPath; entries: VfsEntry[]; long: boolean }
  | { kind: 'cat'; filename: string; content: string }
  | { kind: 'tree'; lines: string[] }
  | { kind: 'help' }
  | { kind: 'theme-list'; active: ThemeId }
  | { kind: 'text'; lines: string[]; tone?: 'default' | 'muted' | 'success' | 'accent' }
  | { kind: 'error'; message: string; hint?: string };

export interface SessionEntry {
  id: string;
  command: string;
  cwd: VfsPath;
  output: TerminalOutputNode | null;
  status: 'ok' | 'error' | 'interrupted';
}

export interface ExecutionContext {
  cwd: VfsPath;
  theme: ThemeId;
  history: string[];
  data: SiteData;
}

export interface ExecutionResult {
  entries: SessionEntry[];
  nextCwd: VfsPath;
  nextTheme?: ThemeId;
  clear?: boolean;
  reset?: boolean;
  openUrl?: string;
  print?: boolean;
}

let entryCounter = 0;
function nextId(prefix = 'cmd'): string {
  entryCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${entryCounter}`;
}

function executeSingle(rawCmd: string, ctx: ExecutionContext): ExecutionResult {
  const parsed = parseCommand(rawCmd);
  if (!parsed) {
    return { entries: [], nextCwd: ctx.cwd };
  }

  const makeEntry = (
    output: TerminalOutputNode | null,
    status: SessionEntry['status'] = 'ok'
  ): SessionEntry => ({
    id: nextId(),
    command: parsed.raw,
    cwd: ctx.cwd,
    output,
    status,
  });

  const { name, args, flags } = parsed;

  if (name === 'clear' || name === 'cls') {
    return { entries: [], nextCwd: ctx.cwd, clear: true };
  }

  if (name === 'reset') {
    return { entries: [], nextCwd: '~', reset: true };
  }

  if (name === 'help' || name === '?') {
    return { entries: [makeEntry({ kind: 'help' })], nextCwd: ctx.cwd };
  }

  if (name === 'whoami' || name === 'neofetch' || name === 'fastfetch' || name === 'about') {
    return { entries: [makeEntry({ kind: 'whoami' })], nextCwd: ctx.cwd };
  }

  if (name === 'resume' || name === 'cv') {
    if (flags.md || flags.raw || flags.markdown) {
      const md = readVirtualFile('~/resume.md', ctx.data) || '';
      return {
        entries: [makeEntry({ kind: 'cat', filename: 'resume.md', content: md })],
        nextCwd: ctx.cwd,
      };
    }
    const shouldPrint = Boolean(flags.print || flags.pdf || args.includes('print'));
    return {
      entries: [makeEntry({ kind: 'resume' })],
      nextCwd: ctx.cwd,
      print: shouldPrint,
    };
  }

  if (name === 'gh' || name === 'calendar' || name === 'contrib' || name === 'contributions') {
    if (args[0] === 'stats' || flags.stats) {
      return { entries: [makeEntry({ kind: 'langs' })], nextCwd: ctx.cwd };
    }
    const initialView: CalendarViewMode =
      flags.monthly || args.includes('monthly') ? 'monthly' : 'grid';
    return {
      entries: [makeEntry({ kind: 'calendar', initialView })],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'git' || name === 'gl') {
    const sub = name === 'gl' ? 'log' : (args[0] || '').toLowerCase();
    if (sub === 'log' || sub === '' || sub === 'status') {
      if (sub === 'status') {
        return {
          entries: [
            makeEntry({
              kind: 'text',
              lines: [
                `On branch main`,
                `Your branch is up to date with 'origin/main'.`,
                `Last synced: ${ctx.data.generatedAt.slice(0, 16).replace('T', ' ')} UTC`,
                `nothing to commit, working tree clean`,
              ],
              tone: 'muted',
            }),
          ],
          nextCwd: ctx.cwd,
        };
      }
      const limitFlag = flags.n || flags.limit;
      const limit =
        typeof limitFlag === 'string' && /^\d+$/.test(limitFlag)
          ? Math.max(1, Math.min(20, Number(limitFlag)))
          : undefined;
      return {
        entries: [makeEntry({ kind: 'gitlog', limit })],
        nextCwd: ctx.cwd,
      };
    }

    return {
      entries: [
        makeEntry(
          {
            kind: 'error',
            message: `git: '${sub}' is not enabled in this read-only terminal.`,
            hint: `Try 'git log' or 'git status'.`,
          },
          'error'
        ),
      ],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'repos' || name === 'projects' || name === 'tools') {
    const sortFlag = typeof flags.sort === 'string' ? flags.sort.toLowerCase() : '';
    const initialSort: RepoSortMode =
      sortFlag === 'stars' || sortFlag === 'name' || sortFlag === 'pushed'
        ? sortFlag
        : sortFlag === 'updated'
          ? 'pushed'
          : 'pushed';
    const langFlag = typeof flags.lang === 'string' ? flags.lang : null;
    return {
      entries: [makeEntry({ kind: 'repos', initialSort, initialLang: langFlag })],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'blog' || name === 'posts' || name === 'articles') {
    return { entries: [makeEntry({ kind: 'blog' })], nextCwd: ctx.cwd };
  }

  if (name === 'langs' || name === 'languages' || name === 'stats') {
    return { entries: [makeEntry({ kind: 'langs' })], nextCwd: ctx.cwd };
  }

  if (name === 'grep' || name === 'search' || name === 'find') {
    const query = args.join(' ').trim();
    if (!query) {
      return {
        entries: [
          makeEntry(
            {
              kind: 'error',
              message: `usage: grep <keyword>`,
              hint: `Example: grep mojian  or  grep CloudFlare`,
            },
            'error'
          ),
        ],
        nextCwd: ctx.cwd,
      };
    }
    return { entries: [makeEntry({ kind: 'grep', query })], nextCwd: ctx.cwd };
  }

  if (name === 'ls' || name === 'll') {
    const target = args[0];
    const resolved = resolvePath(ctx.cwd, target);
    if (!isDirectory(resolved)) {
      return {
        entries: [
          makeEntry(
            {
              kind: 'error',
              message: `ls: cannot access '${target}': No such directory`,
              hint: `Available directories: ~, ~/repos, ~/blog`,
            },
            'error'
          ),
        ],
        nextCwd: ctx.cwd,
      };
    }
    const long = name === 'll' || Boolean(flags.l || flags.a || flags.la);
    const entries = listDirectory(resolved, ctx.data);
    return {
      entries: [makeEntry({ kind: 'ls', path: resolved, entries, long })],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'cd') {
    const target = args[0] || '~';
    const resolved = resolvePath(ctx.cwd, target);
    if (!isDirectory(resolved)) {
      return {
        entries: [
          makeEntry(
            {
              kind: 'error',
              message: `cd: no such directory: ${target}`,
              hint: `Try: cd ~, cd ~/repos, or cd ~/blog`,
            },
            'error'
          ),
        ],
        nextCwd: ctx.cwd,
      };
    }
    return {
      entries: [makeEntry(null)],
      nextCwd: resolved,
    };
  }

  if (name === 'pwd') {
    const full =
      ctx.cwd === '~'
        ? `/Users/${profile.handle}`
        : `/Users/${profile.handle}/${ctx.cwd.slice(2)}`;
    return {
      entries: [makeEntry({ kind: 'text', lines: [full] })],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'cat') {
    const target = args[0];
    if (!target) {
      return {
        entries: [
          makeEntry(
            {
              kind: 'error',
              message: `usage: cat <file>`,
              hint: `Available files: README.md, profile.ts, stats.json, .zshrc`,
            },
            'error'
          ),
        ],
        nextCwd: ctx.cwd,
      };
    }
    const resolved = resolvePath(ctx.cwd, target);
    const content = readVirtualFile(resolved, ctx.data) ?? readVirtualFile(target, ctx.data);
    if (!content) {
      return {
        entries: [
          makeEntry(
            {
              kind: 'error',
              message: `cat: ${target}: No such file`,
              hint: `Try: cat README.md, cat profile.ts, cat stats.json, or cat .zshrc`,
            },
            'error'
          ),
        ],
        nextCwd: ctx.cwd,
      };
    }
    return {
      entries: [makeEntry({ kind: 'cat', filename: target, content })],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'tree') {
    return {
      entries: [makeEntry({ kind: 'tree', lines: buildTreeLines(ctx.data) })],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'theme') {
    const requested = (args[0] || '').toLowerCase();
    if (!requested) {
      return {
        entries: [makeEntry({ kind: 'theme-list', active: ctx.theme })],
        nextCwd: ctx.cwd,
      };
    }
    if (!isValidTheme(requested)) {
      return {
        entries: [
          makeEntry(
            {
              kind: 'error',
              message: `theme: unknown palette '${requested}'`,
              hint: `Available themes: ${THEMES.map((t) => t.id).join(' | ')}`,
            },
            'error'
          ),
        ],
        nextCwd: ctx.cwd,
      };
    }
    const meta = THEMES.find((t) => t.id === requested)!;
    return {
      entries: [
        makeEntry({
          kind: 'text',
          lines: [`Switched terminal palette → ${meta.id} (${meta.label}) — ${meta.description}`],
          tone: 'success',
        }),
      ],
      nextCwd: ctx.cwd,
      nextTheme: requested,
    };
  }

  if (name === 'open') {
    const target = (args[0] || '').toLowerCase();
    if (!target) {
      return {
        entries: [
          makeEntry(
            {
              kind: 'error',
              message: `usage: open <github|blog|x|repo-name>`,
              hint: `Example: open github  or  open ${ctx.data.repos[0]?.name || 'mojian'}`,
            },
            'error'
          ),
        ],
        nextCwd: ctx.cwd,
      };
    }

    let url: string | undefined;
    if (target === 'github' || target === 'gh') url = profile.githubUrl;
    else if (target === 'blog') url = profile.blogUrl;
    else if (target === 'x' || target === 'twitter') url = profile.twitterUrl;
    else {
      const repo = ctx.data.repos.find((r) => r.name.toLowerCase() === target);
      if (repo) url = repo.href;
    }

    if (!url) {
      return {
        entries: [
          makeEntry(
            {
              kind: 'error',
              message: `open: cannot resolve target '${target}'`,
              hint: `Try: open github | open blog | open x | open <repo-name>`,
            },
            'error'
          ),
        ],
        nextCwd: ctx.cwd,
      };
    }

    return {
      entries: [
        makeEntry({
          kind: 'text',
          lines: [`Opening ${url} in a new tab...`],
          tone: 'accent',
        }),
      ],
      nextCwd: ctx.cwd,
      openUrl: url,
    };
  }

  if (name === 'date') {
    return {
      entries: [makeEntry({ kind: 'text', lines: [new Date().toString()] })],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'uname') {
    return {
      entries: [
        makeEntry({
          kind: 'text',
          lines: [
            `PaperTerm 2.0.0 ${profile.handle}@${profile.host} WebKit/Blink React19 TypeScript5.8`,
          ],
        }),
      ],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'echo') {
    return {
      entries: [makeEntry({ kind: 'text', lines: [args.join(' ')] })],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'history') {
    const lines =
      ctx.history.length > 0
        ? ctx.history.slice(-15).map((cmd, idx) => `  ${String(idx + 1).padStart(2, ' ')}  ${cmd}`)
        : ['  (no commands recorded in this session yet)'];
    return {
      entries: [makeEntry({ kind: 'text', lines, tone: 'muted' })],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'sudo') {
    return {
      entries: [
        makeEntry(
          {
            kind: 'error',
            message: `${profile.handle} is not in the sudoers file. This quiet autumn afternoon will be reported.`,
          },
          'error'
        ),
      ],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'rm') {
    return {
      entries: [
        makeEntry({
          kind: 'text',
          lines: [`rm: read-only paper filesystem — the autumn leaves stay where they fell.`],
          tone: 'accent',
        }),
      ],
      nextCwd: ctx.cwd,
    };
  }

  if (name === 'autumn' || name === 'pine') {
    return {
      entries: [
        makeEntry({
          kind: 'text',
          lines: [
            `  「秋风飘起黄叶落，纸面终端松影长。」`,
            `   — ${profile.siteName} (${profile.siteUrl})`,
          ],
          tone: 'accent',
        }),
      ],
      nextCwd: ctx.cwd,
    };
  }

  return {
    entries: [
      makeEntry(
        {
          kind: 'error',
          message: `zsh: command not found: ${parsed.name}`,
          hint: `Type 'help' for available commands, or press ⌘K / Ctrl+K for the command palette.`,
        },
        'error'
      ),
    ],
    nextCwd: ctx.cwd,
  };
}

export function executeCommandLine(input: string, ctx: ExecutionContext): ExecutionResult {
  const segments = splitCommandChain(input);
  let currentCwd = ctx.cwd;
  let currentTheme = ctx.theme;
  let nextTheme: ThemeId | undefined;
  let clear = false;
  let reset = false;
  let openUrl: string | undefined;
  let print = false;
  const collected: SessionEntry[] = [];

  for (const segment of segments) {
    const res = executeSingle(segment, {
      ...ctx,
      cwd: currentCwd,
      theme: currentTheme,
    });
    currentCwd = res.nextCwd;
    if (res.nextTheme) {
      currentTheme = res.nextTheme;
      nextTheme = res.nextTheme;
    }
    if (res.clear) {
      collected.length = 0;
      clear = true;
    }
    if (res.reset) {
      collected.length = 0;
      reset = true;
    }
    if (res.openUrl) {
      openUrl = res.openUrl;
    }
    if (res.print) {
      print = true;
    }
    collected.push(...res.entries);
  }

  return {
    entries: collected,
    nextCwd: currentCwd,
    nextTheme,
    clear,
    reset,
    openUrl,
    print,
  };
}
