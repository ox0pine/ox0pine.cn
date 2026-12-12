export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  date: string; // YYYY-MM-DD
  count: number;
  level: ContributionLevel;
  weekday: number; // 0 (Sun) - 6 (Sat)
}

export interface ContributionWeek {
  days: ContributionDay[];
}

export interface MonthlyContribution {
  month: string; // YYYY-MM
  label: string; // e.g. 'Jan', 'Feb'
  count: number;
}

export interface ContributionCalendarData {
  total: number;
  rangeStart: string;
  rangeEnd: string;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  averagePerActiveDay: number;
  maxDay: {
    date: string;
    count: number;
  };
  weeks: ContributionWeek[];
  monthly: MonthlyContribution[];
}

export interface LanguageStat {
  name: string;
  count: number;
  percentage: number;
  color: string;
}

export interface RepoItem {
  name: string;
  href: string;
  description: string;
  language: string | null;
  languageColor: string;
  stars: number;
  forks: number;
  updatedAt: string;
  pushedAt: string;
  homepage: string | null;
  topics: string[];
}

export interface CommitItem {
  sha: string;
  repo: string;
  branch: string;
  message: string;
  date: string; // ISO or YYYY-MM-DD
  href: string;
}

export interface ArticleItem {
  title: string;
  href: string;
  date: string;
}

export interface GitHubProfileStats {
  login: string;
  name: string;
  bio: string;
  followers: number;
  following: number;
  publicRepos: number;
  totalStars: number;
  createdAt: string;
  location: string | null;
}

export interface SiteData {
  generatedAt: string;
  github: GitHubProfileStats;
  contributions: ContributionCalendarData;
  languages: LanguageStat[];
  repos: RepoItem[];
  commits: CommitItem[];
  articles: ArticleItem[];
}
