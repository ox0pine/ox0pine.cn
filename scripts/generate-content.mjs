import { mkdir, writeFile } from 'node:fs/promises';
import { profile } from '../config/profile.ts';

const HANDLE = profile.handle;
const BLOG_URL = profile.blogUrl;
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const LANGUAGE_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#d4a72c',
  Go: '#00add8',
  Rust: '#c85a32',
  Python: '#3572a5',
  HTML: '#d9573b',
  CSS: '#6655aa',
  Shell: '#4f8a5b',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  C: '#6b7280',
  'C++': '#c2416d',
  Java: '#b07219',
  Kotlin: '#7f52ff',
  Swift: '#e05a33',
  Lua: '#2c5da9',
  Zig: '#d6992e',
  Nix: '#5277c3',
  Markdown: '#4b5563',
};

function githubHeaders(extra = {}) {
  const headers = {
    'User-Agent': `${HANDLE}-terminal-generator`,
    Accept: 'application/vnd.github+json',
    ...extra,
  };
  if (GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchText(url, headers = {}) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    headers: {
      'User-Agent': `${HANDLE}-terminal-generator`,
      Accept: 'text/html,application/xhtml+xml,application/atom+xml,application/json;q=0.9,*/*;q=0.8',
      ...headers,
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.text();
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    ...options,
    headers: githubHeaders(options.headers),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

function decodeHtmlEntities(value) {
  return String(value || '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function sanitizeOneLine(value) {
  return String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function languageColor(lang) {
  if (!lang) return '#7c776b';
  return LANGUAGE_COLORS[lang] || '#6b705c';
}

/* -------------------------------------------------------------------------- */
/*  Blog Timeline Parser                                                      */
/* -------------------------------------------------------------------------- */

const TIMELINE_PATTERNS = [
  /const\s+timelineData\s*=\s*/,
  /const\s*\{\s*types\s*=\s*\[\]\s*,\s*posts\s*=\s*\[\]\s*\}\s*=\s*/,
];

function findObjectEnd(text, start) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function parseArticles(html) {
  let timelineData = null;
  for (const pattern of TIMELINE_PATTERNS) {
    const match = pattern.exec(html);
    if (!match) continue;
    const start = match.index + match[0].length;
    const end = findObjectEnd(html, start);
    if (end !== -1) {
      timelineData = JSON.parse(html.slice(start, end));
      break;
    }
  }

  if (!timelineData) {
    throw new Error('No timeline data found in blog homepage');
  }

  const items = [];
  for (const post of timelineData.posts || []) {
    const title = decodeHtmlEntities(post.title || '');
    const href = new URL(String(post.path || '/'), BLOG_URL).toString();
    const date = String(post.date || '').slice(0, 10);

    if (!title || !date || items.some((item) => item.href === href)) {
      continue;
    }
    items.push({ title, href, date });
    if (items.length >= profile.limits.articles) {
      break;
    }
  }

  return items;
}

/* -------------------------------------------------------------------------- */
/*  GitHub Contributions Calendar (GraphQL primary + HTML public fallback)    */
/* -------------------------------------------------------------------------- */

function mapGraphQLLevel(level) {
  switch (level) {
    case 'FIRST_QUARTILE':
      return 1;
    case 'SECOND_QUARTILE':
      return 2;
    case 'THIRD_QUARTILE':
      return 3;
    case 'FOURTH_QUARTILE':
      return 4;
    default:
      return 0;
  }
}

async function fetchContributionsViaGraphQL() {
  if (!GITHUB_TOKEN) return null;

  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
                weekday
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetchJson('https://api.github.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { login: HANDLE } }),
  });

  const calendar = res?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!calendar?.weeks?.length) {
    return null;
  }

  const days = [];
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays) {
      days.push({
        date: day.date,
        count: Number(day.contributionCount) || 0,
        level: mapGraphQLLevel(day.contributionLevel),
        weekday: Number(day.weekday),
      });
    }
  }

  return buildContributionCalendar(days, Number(calendar.totalContributions));
}

async function fetchContributionsViaHtml() {
  const html = await fetchText(`https://github.com/users/${HANDLE}/contributions`, {
    Accept: 'text/html',
  });

  // Extract tooltip counts: <tool-tip ... for="contribution-day-component-X-Y" ...>12 contributions on ...</tool-tip>
  const tooltipCounts = new Map();
  const tooltipRegex = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  let tooltipMatch;
  while ((tooltipMatch = tooltipRegex.exec(html)) !== null) {
    const id = tooltipMatch[1];
    const text = sanitizeOneLine(tooltipMatch[2].replace(/<[^>]+>/g, ''));
    const countMatch = /^(\d+)\s+contribution/i.exec(text);
    const count = countMatch ? Number(countMatch[1]) : 0;
    tooltipCounts.set(id, count);
  }

  // Extract day cells: <td ... id="contribution-day-component-..." ... data-date="YYYY-MM-DD" ... data-level="0..4" ...>
  const days = [];
  const tdRegex = /<td\b[^>]*ContributionCalendar-day[^>]*>/g;
  let tdMatch;
  while ((tdMatch = tdRegex.exec(html)) !== null) {
    const tag = tdMatch[0];
    const dateMatch = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(tag);
    if (!dateMatch) continue;

    const date = dateMatch[1];
    const levelMatch = /data-level="([0-4])"/.exec(tag);
    const idMatch = /id="([^"]+)"/.exec(tag);
    const level = levelMatch ? Number(levelMatch[1]) : 0;
    const count = idMatch && tooltipCounts.has(idMatch[1]) ? tooltipCounts.get(idMatch[1]) : 0;
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();

    days.push({ date, count, level, weekday });
  }

  if (days.length === 0) {
    throw new Error('Could not parse GitHub contribution calendar cells from HTML');
  }

  days.sort((a, b) => a.date.localeCompare(b.date));

  // Optional header total fallback
  const headerTotalMatch = /([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i.exec(html);
  const parsedHeaderTotal = headerTotalMatch
    ? Number(headerTotalMatch[1].replace(/,/g, ''))
    : undefined;

  return buildContributionCalendar(days, parsedHeaderTotal);
}

function buildContributionCalendar(sortedDays, reportedTotal) {
  const days = [...sortedDays].sort((a, b) => a.date.localeCompare(b.date));
  const computedTotal = days.reduce((sum, d) => sum + d.count, 0);
  const total = computedTotal > 0 ? computedTotal : reportedTotal || 0;

  // Group into Sunday-to-Saturday weeks
  const weeks = [];
  let currentWeek = [];
  for (const day of days) {
    if (day.weekday === 0 && currentWeek.length > 0) {
      weeks.push({ days: currentWeek });
      currentWeek = [];
    }
    currentWeek.push(day);
  }
  if (currentWeek.length > 0) {
    weeks.push({ days: currentWeek });
  }

  // Compute streaks, active days, max day
  let longestStreak = 0;
  let running = 0;
  let activeDays = 0;
  let maxDay = { date: days[0]?.date || '', count: 0 };

  for (const day of days) {
    if (day.count > 0) {
      activeDays += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
      if (day.count > maxDay.count) {
        maxDay = { date: day.date, count: day.count };
      }
    } else {
      running = 0;
    }
  }

  // Current streak: count backwards from latest day (allowing today = 0 if yesterday > 0)
  let currentStreak = 0;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].count > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  // Monthly aggregation (last 12 calendar months represented)
  const monthMap = new Map();
  for (const day of days) {
    const ym = day.date.slice(0, 7);
    monthMap.set(ym, (monthMap.get(ym) || 0) + day.count);
  }
  const monthly = [...monthMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([month, count]) => {
      const monthIdx = Number(month.slice(5, 7)) - 1;
      return {
        month,
        label: MONTH_LABELS[monthIdx] || month.slice(5, 7),
        count,
      };
    });

  const averagePerActiveDay =
    activeDays > 0 ? Math.round((total / activeDays) * 10) / 10 : 0;

  return {
    total,
    rangeStart: days[0]?.date || '',
    rangeEnd: days[days.length - 1]?.date || '',
    currentStreak,
    longestStreak,
    activeDays,
    averagePerActiveDay,
    maxDay,
    weeks,
    monthly,
  };
}

async function fetchContributions() {
  try {
    const gql = await fetchContributionsViaGraphQL();
    if (gql) {
      console.log(`Fetched contributions via GraphQL (${gql.total} total).`);
      return gql;
    }
  } catch (error) {
    console.warn(`GraphQL contributions failed, falling back to HTML: ${error.message}`);
  }

  const htmlCal = await fetchContributionsViaHtml();
  console.log(`Fetched contributions via public HTML (${htmlCal.total} total).`);
  return htmlCal;
}

/* -------------------------------------------------------------------------- */
/*  Repos, Languages & Recent Commits                                         */
/* -------------------------------------------------------------------------- */

function computeLanguages(nonForkRepos) {
  const counts = new Map();
  for (const repo of nonForkRepos) {
    if (!repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
  }
  const total = [...counts.values()].reduce((acc, n) => acc + n, 0);
  if (total === 0) return [];

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, profile.limits.languages)
    .map(([name, count]) => ({
      name,
      count,
      percentage: Math.round((count / total) * 1000) / 10,
      color: languageColor(name),
    }));
}

function parseRepos(rawRepos) {
  const nonFork = rawRepos
    .filter((repo) => !repo.fork && !repo.private && !repo.archived)
    .sort((a, b) => String(b.pushed_at || b.updated_at).localeCompare(String(a.pushed_at || a.updated_at)));

  const totalStars = nonFork.reduce((sum, repo) => sum + (Number(repo.stargazers_count) || 0), 0);
  const languages = computeLanguages(nonFork);

  const repos = nonFork.slice(0, profile.limits.repos).map((repo) => ({
    name: repo.name,
    href: repo.html_url,
    description: sanitizeOneLine(repo.description) || '公开代码仓库。',
    language: repo.language || null,
    languageColor: languageColor(repo.language),
    stars: Number(repo.stargazers_count) || 0,
    forks: Number(repo.forks_count) || 0,
    updatedAt: String(repo.updated_at || '').slice(0, 10),
    pushedAt: String(repo.pushed_at || repo.updated_at || '').slice(0, 10),
    homepage: repo.homepage ? sanitizeOneLine(repo.homepage) : null,
    topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 4) : [],
  }));

  return { repos, languages, totalStars, nonFork };
}

async function fetchUserProfile() {
  try {
    return await fetchJson(`https://api.github.com/users/${HANDLE}`);
  } catch (error) {
    console.warn(`GitHub user API failed (${error.message}), falling back to public profile HTML.`);
    const html = await fetchText(`https://github.com/${HANDLE}`, { Accept: 'text/html' });

    const bioMatch = /class="p-note user-profile-bio[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(html);
    const bio = bioMatch ? sanitizeOneLine(decodeHtmlEntities(bioMatch[1].replace(/<[^>]+>/g, ' '))) : '';

    const followersMatch = /tab=followers"[^>]*>[\s\S]*?<span[^>]*>([\d.,kKmM]+)<\/span>/i.exec(html);
    const followingMatch = /tab=following"[^>]*>[\s\S]*?<span[^>]*>([\d.,kKmM]+)<\/span>/i.exec(html);
    const reposCountMatch = /tab=repositories"[^>]*>[\s\S]*?<span[^>]*class="Counter"[^>]*>([\d,]+)<\/span>/i.exec(html);
    const locationMatch = /itemprop="homeLocation"[^>]*>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/i.exec(html);

    const parseCompact = (raw) => {
      if (!raw) return 0;
      const clean = raw.replace(/,/g, '').trim().toLowerCase();
      if (clean.endsWith('k')) return Math.round(parseFloat(clean) * 1000);
      if (clean.endsWith('m')) return Math.round(parseFloat(clean) * 1000000);
      return Number(clean) || 0;
    };

    return {
      login: HANDLE,
      name: profile.author,
      bio: bio || profile.intro,
      followers: parseCompact(followersMatch?.[1]),
      following: parseCompact(followingMatch?.[1]),
      public_repos: parseCompact(reposCountMatch?.[1]),
      created_at: '',
      location: locationMatch ? sanitizeOneLine(decodeHtmlEntities(locationMatch[1])) : null,
    };
  }
}

async function fetchRawRepos() {
  try {
    return await fetchJson(`https://api.github.com/users/${HANDLE}/repos?sort=pushed&per_page=100`);
  } catch (error) {
    console.warn(`GitHub repos API failed (${error.message}), falling back to public repositories HTML.`);
    const html = await fetchText(`https://github.com/${HANDLE}?tab=repositories&type=source`, {
      Accept: 'text/html',
    });

    const items = [];
    const liRegex = /<li[^>]*itemprop="owns"[^>]*>([\s\S]*?)<\/li>/gi;
    let match;
    while ((match = liRegex.exec(html)) !== null) {
      const block = match[1];
      const nameMatch = /itemprop="name codeRepository"[^>]*>([\s\S]*?)<\/a>/i.exec(block);
      if (!nameMatch) continue;
      const name = sanitizeOneLine(decodeHtmlEntities(nameMatch[1].replace(/<[^>]+>/g, '')));
      if (!name) continue;

      const isFork = /class="[^"]*fork[^"]*"/i.test(block) && /Forked from/i.test(block);
      const isArchived = /Public archive/i.test(block);
      const descMatch = /itemprop="description"[^>]*>([\s\S]*?)<\/p>/i.exec(block);
      const langMatch = /itemprop="programmingLanguage"[^>]*>([\s\S]*?)<\/span>/i.exec(block);
      const starsMatch = /href="\/[^"]+\/stargazers"[^>]*>[\s\S]*?([\d,]+)\s*<\/a>/i.exec(block);
      const forksMatch = /href="\/[^"]+\/forks"[^>]*>[\s\S]*?([\d,]+)\s*<\/a>/i.exec(block);
      const timeMatch = /<relative-time[^>]*datetime="([^"]+)"/i.exec(block);

      const updatedAt = timeMatch ? timeMatch[1] : new Date().toISOString();

      items.push({
        name,
        full_name: `${HANDLE}/${name}`,
        html_url: `https://github.com/${HANDLE}/${name}`,
        description: descMatch
          ? sanitizeOneLine(decodeHtmlEntities(descMatch[1].replace(/<[^>]+>/g, ' ')))
          : '',
        language: langMatch ? sanitizeOneLine(decodeHtmlEntities(langMatch[1])) : null,
        stargazers_count: starsMatch ? Number(starsMatch[1].replace(/,/g, '')) || 0 : 0,
        forks_count: forksMatch ? Number(forksMatch[1].replace(/,/g, '')) || 0 : 0,
        updated_at: updatedAt,
        pushed_at: updatedAt,
        default_branch: 'main',
        fork: isFork,
        private: false,
        archived: isArchived,
        homepage: null,
        topics: [],
      });
    }

    return items;
  }
}

async function fetchRepoCommitsAtom(repo) {
  const xml = await fetchText(`https://github.com/${repo.full_name}/commits.atom`, {
    Accept: 'application/atom+xml,application/xml,text/xml',
  });
  const entries = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi;
  let match;
  while ((match = entryRegex.exec(xml)) !== null) {
    const chunk = match[1];
    const idMatch = /<id>[^<]*\/([0-9a-f]{7,40})<\/id>/i.exec(chunk);
    const linkMatch = /<link[^>]*href="([^"]+)"/i.exec(chunk);
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(chunk);
    const updatedMatch = /<updated>([^<]+)<\/updated>/i.exec(chunk);
    const fullSha = idMatch?.[1] || '';
    const sha = fullSha.slice(0, 7);
    const message = sanitizeOneLine(decodeHtmlEntities(titleMatch?.[1] || ''));
    const date = String(updatedMatch?.[1] || '').slice(0, 10);
    if (!sha || !message) continue;
    if (/^chore:\s*refresh generated content/i.test(message)) continue;
    entries.push({
      sha,
      repo: repo.name,
      branch: repo.default_branch || 'main',
      message,
      date,
      href: linkMatch?.[1] || `${repo.html_url}/commit/${fullSha}`,
    });
    if (entries.length >= 4) break;
  }
  return entries;
}

async function fetchRecentCommits(nonForkRepos) {
  const commits = [];
  const seen = new Set();

  // 1. Try public events API first
  try {
    const events = await fetchJson(
      `https://api.github.com/users/${HANDLE}/events/public?per_page=40`
    );

    for (const event of events) {
      if (event.type !== 'PushEvent') continue;
      const fullRepo = event.repo?.name || '';
      const repoShort = fullRepo.includes('/') ? fullRepo.split('/')[1] : fullRepo;
      const branch = String(event.payload?.ref || 'refs/heads/main').replace('refs/heads/', '');
      const eventCommits = Array.isArray(event.payload?.commits) ? event.payload.commits : [];

      for (const c of [...eventCommits].reverse()) {
        const sha = String(c.sha || '').slice(0, 7);
        const message = sanitizeOneLine(String(c.message || '').split('\n')[0]);
        if (!sha || !message || seen.has(sha)) continue;
        if (/^chore:\s*refresh generated content/i.test(message)) continue;
        seen.add(sha);
        commits.push({
          sha,
          repo: repoShort,
          branch,
          message,
          date: String(event.created_at || '').slice(0, 10),
          href: `https://github.com/${fullRepo}/commit/${c.sha}`,
        });
        if (commits.length >= profile.limits.commits) break;
      }
      if (commits.length >= profile.limits.commits) break;
    }
  } catch (error) {
    console.warn(`Public events API skipped: ${error.message}`);
  }

  // 2. Supplement from top recently pushed repos (REST API -> Atom feed fallback)
  if (commits.length < profile.limits.commits) {
    const topRepos = nonForkRepos
      .filter((r) => r.name !== `${HANDLE}.cn` || nonForkRepos.length <= 3)
      .slice(0, 5);
    const repoList = topRepos.length > 0 ? topRepos : nonForkRepos.slice(0, 5);

    const repoCommitResults = await Promise.allSettled(
      repoList.map(async (repo) => {
        try {
          const list = await fetchJson(
            `https://api.github.com/repos/${repo.full_name}/commits?per_page=4`
          );
          return list
            .map((item) => {
              const fullSha = String(item.sha || '');
              const sha = fullSha.slice(0, 7);
              const message = sanitizeOneLine(String(item.commit?.message || '').split('\n')[0]);
              const date = String(
                item.commit?.author?.date || item.commit?.committer?.date || ''
              ).slice(0, 10);
              return {
                sha,
                repo: repo.name,
                branch: repo.default_branch || 'main',
                message,
                date,
                href: item.html_url || `${repo.html_url}/commit/${fullSha}`,
              };
            })
            .filter((c) => c.sha && c.message && !/^chore:\s*refresh generated content/i.test(c.message));
        } catch {
          return fetchRepoCommitsAtom(repo);
        }
      })
    );

    const fallbackCommits = [];
    for (const result of repoCommitResults) {
      if (result.status !== 'fulfilled') continue;
      for (const item of result.value) {
        if (seen.has(item.sha)) continue;
        seen.add(item.sha);
        fallbackCommits.push(item);
      }
    }

    fallbackCommits.sort((a, b) => b.date.localeCompare(a.date));
    for (const c of fallbackCommits) {
      commits.push(c);
      if (commits.length >= profile.limits.commits) break;
    }
  }

  return commits
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, profile.limits.commits);
}

/* -------------------------------------------------------------------------- */
/*  Output Writer                                                             */
/* -------------------------------------------------------------------------- */

function toTsModule(data) {
  return [
    `import type { SiteData } from '../src/types/site';`,
    ``,
    `export const siteData: SiteData = ${JSON.stringify(data, null, 2)};`,
    ``,
  ].join('\n');
}

async function syncAvatar() {
  try {
    const response = await fetch(profile.avatarUrl, {
      signal: AbortSignal.timeout(20000),
      headers: {
        'User-Agent': `${HANDLE}-terminal-generator`,
        Accept: 'image/png,image/*;q=0.9,*/*;q=0.8',
      },
    });
    if (!response.ok) return false;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < 100) return false;
    await mkdir(new URL('../public/', import.meta.url), { recursive: true });
    await writeFile(new URL('../public/avatar.png', import.meta.url), buffer);
    return true;
  } catch (error) {
    console.warn(`Avatar sync skipped: ${error.message}`);
    return false;
  }
}

async function main() {
  const [blogHtml, userProfile, rawRepos, contributions, avatarUpdated] = await Promise.all([
    fetchText(BLOG_URL),
    fetchUserProfile(),
    fetchRawRepos(),
    fetchContributions(),
    syncAvatar(),
  ]);

  const { repos, languages, totalStars, nonFork } = parseRepos(rawRepos);
  const [articles, commits] = await Promise.all([
    Promise.resolve(parseArticles(blogHtml)),
    fetchRecentCommits(nonFork),
  ]);

  const data = {
    generatedAt: new Date().toISOString(),
    github: {
      login: userProfile.login || HANDLE,
      name: userProfile.name || profile.author,
      bio: sanitizeOneLine(userProfile.bio) || profile.intro,
      followers: Number(userProfile.followers) || 0,
      following: Number(userProfile.following) || 0,
      publicRepos: Number(userProfile.public_repos) || nonFork.length,
      totalStars,
      createdAt: String(userProfile.created_at || '').slice(0, 10),
      location: userProfile.location ? sanitizeOneLine(userProfile.location) : null,
    },
    contributions,
    languages,
    repos,
    commits,
    articles,
  };

  await mkdir(new URL('../data/', import.meta.url), { recursive: true });
  await writeFile(new URL('../data/site-data.ts', import.meta.url), toTsModule(data), 'utf8');

  console.log(
    `Generated site-data.ts: ${data.contributions.total} contributions, ${data.repos.length} repos, ${data.commits.length} commits, ${data.articles.length} articles.${avatarUpdated ? ' Synced public/avatar.png.' : ''}`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
