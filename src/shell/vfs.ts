import { profile } from '../../config/profile';
import { resumeConfig } from '../../config/resume';
import type { SiteData } from '@/types/site';
import { buildResumeMarkdown } from '@/utils/resumeMarkdown';

export type VfsPath = '~' | '~/repos' | '~/blog';

export interface VfsEntry {
  name: string;
  type: 'dir' | 'file' | 'link';
  permissions: string;
  size: string;
  date: string;
  description?: string;
  href?: string;
}

export function resolvePath(cwd: VfsPath, target?: string): string {
  if (!target || target === '~' || target === '/') return '~';

  const normalized = target.replace(/\/+$/, '');
  if (normalized === '.') return cwd;
  if (normalized === '..') {
    return cwd === '~' ? '~' : '~';
  }
  if (normalized.startsWith('~/')) {
    return normalized;
  }
  if (cwd === '~') {
    return `~/${normalized}`;
  }
  return `${cwd}/${normalized}`;
}

export function isDirectory(path: string): path is VfsPath {
  return path === '~' || path === '~/repos' || path === '~/blog';
}

export function listDirectory(path: VfsPath, data: SiteData): VfsEntry[] {
  const syncDate = data.generatedAt.slice(0, 10);

  if (path === '~') {
    return [
      {
        name: 'repos/',
        type: 'dir',
        permissions: 'drwxr-xr-x',
        size: `${data.repos.length} items`,
        date: data.repos[0]?.pushedAt || syncDate,
        description: 'GitHub public repositories',
      },
      {
        name: 'blog/',
        type: 'dir',
        permissions: 'drwxr-xr-x',
        size: `${data.articles.length} items`,
        date: data.articles[0]?.date || syncDate,
        description: 'Recent posts synced from blog.ox0pine.cn',
      },
      {
        name: 'README.md',
        type: 'file',
        permissions: '-rw-r--r--',
        size: '1.2K',
        date: syncDate,
        description: 'Terminal homepage overview & shortcuts',
      },
      {
        name: 'resume.md',
        type: 'file',
        permissions: '-rw-r--r--',
        size: '2.8K',
        date: syncDate,
        description: 'AI Application / Full-Stack Engineer resume (printable PDF)',
      },
      {
        name: 'profile.ts',
        type: 'file',
        permissions: '-rw-r--r--',
        size: '0.9K',
        date: syncDate,
        description: 'Site identity & links configuration',
      },
      {
        name: 'stats.json',
        type: 'file',
        permissions: '-r--r--r--',
        size: '0.6K',
        date: syncDate,
        description: 'GitHub contributions & language metrics',
      },
      {
        name: '.zshrc',
        type: 'file',
        permissions: '-rw-r--r--',
        size: '0.5K',
        date: syncDate,
        description: 'Interactive shell configuration',
      },
    ];
  }

  if (path === '~/repos') {
    return data.repos.map((repo) => ({
      name: repo.name,
      type: 'link',
      permissions: 'lrwxr-xr-x',
      size: `★ ${repo.stars}`,
      date: repo.pushedAt,
      description: repo.description,
      href: repo.href,
    }));
  }

  return data.articles.map((article) => ({
    name: `${article.date}-${article.title}.md`,
    type: 'link',
    permissions: '-rw-r--r--',
    size: 'post',
    date: article.date,
    description: article.title,
    href: article.href,
  }));
}

export function readVirtualFile(path: string, data: SiteData): string | null {
  const lower = path.toLowerCase();

  if (lower === '~/readme.md' || lower === 'readme.md' || lower === 'readme') {
    return [
      `# ${profile.siteName} (${profile.handle}@${profile.host})`,
      ``,
      `${profile.intro}`,
      ``,
      `## Quick Commands`,
      `  whoami / neofetch      Display profile card & system specs`,
      `  gh / calendar          52-week GitHub contribution heatmap & streaks`,
      `  git log                Recent public repository commits`,
      `  repos / ls ~/repos     Active public repositories`,
      `  blog / ls ~/blog       Latest posts from ${profile.blogUrl}`,
      `  grep <keyword>         Full-text search across repos, commits & posts`,
      `  theme <name>           Switch palette (paper | autumn | night | phosphor)`,
      `  ⌘K / Ctrl+K            Open fuzzy command palette`,
      ``,
      `Synced automatically via GitHub Actions (${data.generatedAt.slice(0, 10)}).`,
    ].join('\n');
  }

  if (lower === '~/resume.md' || lower === 'resume.md' || lower === 'resume') {
    return buildResumeMarkdown(resumeConfig, data);
  }

  if (lower === '~/profile.ts' || lower === 'profile.ts') {
    return [
      `export const profile = {`,
      `  siteName: '${profile.siteName}',`,
      `  handle: '${profile.handle}',`,
      `  siteUrl: '${profile.siteUrl}',`,
      `  blogUrl: '${profile.blogUrl}',`,
      `  githubUrl: '${profile.githubUrl}',`,
      `  twitterUrl: '${profile.twitterUrl}',`,
      `  defaultTheme: '${profile.defaultTheme}',`,
      `} as const;`,
    ].join('\n');
  }

  if (lower === '~/stats.json' || lower === 'stats.json') {
    return JSON.stringify(
      {
        handle: data.github.login,
        totalContributions: data.contributions.total,
        currentStreak: data.contributions.currentStreak,
        longestStreak: data.contributions.longestStreak,
        activeDays: data.contributions.activeDays,
        peakDay: data.contributions.maxDay,
        publicRepos: data.github.publicRepos,
        totalStars: data.github.totalStars,
        followers: data.github.followers,
        topLanguages: data.languages.map((l) => `${l.name} (${l.percentage}%)`),
        syncedAt: data.generatedAt,
      },
      null,
      2
    );
  }

  if (lower === '~/.zshrc' || lower === '.zshrc') {
    return [
      `# ${profile.handle}@${profile.host} shell configuration`,
      `export PROMPT="%F{pine}${profile.handle}@${profile.host}%f:%F{amber}%~%f$ "`,
      `export TERM_THEME="paper" # paper | autumn | night | phosphor`,
      `export EDITOR="mojian"`,
      ``,
      `alias ll="ls -la"`,
      `alias g="gh contrib"`,
      `alias gl="git log --oneline"`,
      `alias posts="blog"`,
    ].join('\n');
  }

  return null;
}

export function buildTreeLines(data: SiteData): string[] {
  const lines: string[] = ['~'];
  lines.push('├── README.md');
  lines.push('├── resume.md');
  lines.push('├── profile.ts');
  lines.push('├── stats.json');
  lines.push('├── .zshrc');
  lines.push('├── repos/');
  data.repos.forEach((repo, idx) => {
    const branch = idx === data.repos.length - 1 ? '└──' : '├──';
    const lang = repo.language ? ` [${repo.language}]` : '';
    lines.push(`│   ${branch} ${repo.name}${lang}`);
  });
  lines.push('└── blog/');
  data.articles.forEach((article, idx) => {
    const branch = idx === data.articles.length - 1 ? '└──' : '├──';
    lines.push(`    ${branch} ${article.date}  ${article.title}`);
  });
  lines.push('');
  lines.push(`2 directories, ${5 + data.repos.length + data.articles.length} entries`);
  return lines;
}
