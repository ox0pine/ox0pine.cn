export const profile = {
  siteUrl: 'https://ox0pine.cn',
  title: 'ox0pine@cn: ~ | 秋风飘起黄叶落',
  siteName: '秋风飘起黄叶落',
  author: '秋风飘起黄叶落',
  handle: 'ox0pine',
  host: 'cn',
  shell: 'zsh',
  description:
    '秋风飘起黄叶落的纸感终端个人主页，集中展示 GitHub Commit 日历、近期提交、公开仓库与博客文章。',
  intro: '这里收拢了近来的代码提交、手边的工具与博客文章，像一页安静生长的纸面终端。',
  keywords: ['秋风飘起黄叶落', 'ox0pine', '终端主页', 'GitHub', 'Commit 日历', '博客', '开源项目'],
  blogUrl: 'https://blog.ox0pine.cn/',
  githubUrl: 'https://github.com/ox0pine',
  twitterUrl: 'https://x.com/ox0pine',
  avatarUrl: 'https://avatars.githubusercontent.com/u/95489429?v=4',
  faviconPath: '/avatar.png',
  defaultTheme: 'paper',
  limits: {
    articles: 6,
    repos: 6,
    commits: 8,
    languages: 6,
  },
} as const;

export type Profile = typeof profile;
