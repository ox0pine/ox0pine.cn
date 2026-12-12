# ox0pine@cn — 纸感终端个人主页

一个从头构建的**纸感浅色终端（Paper-Light Terminal）**个人主页，使用 React 19、TypeScript、Vite 与原生 CSS 变量系统打造（零外部 UI/图表/CSS 框架依赖），集中展示：

- **`neofetch` 个人名片**：ASCII 松针徽标、社交入口、仓库/星标统计与 ANSI 色板
- **`gh contrib` GitHub Commit 日历**：完整 52 周热力图（支持 `↑↓←→` Roving Tabindex 键盘漫游、防溢出浮层、强度档位高亮筛选、`heatmap` / `monthly` 视图切换）、连续提交 Streak 统计与交互式语言分布条
- **`git log` 近期提交动态**：最近活跃公开仓库的真实 Commit 记录流
- **`repos` 公开仓库**：支持按最近推送 / Star 数 / 名称排序，并与语言分布条联动筛选
- **`blog` 最近文章**：自动抓取博客时间线
- **真实可交互 Shell & `⌘K` 命令面板**：支持引号与 `&&` / `;` 链式解析、zsh 风格行内幽灵自动补全（`Tab` / `→`）、命令历史（`↑↓`）、虚拟只读文件系统（`ls` / `cd` / `cat` / `tree` / `grep`）、View Transitions API 圆形扩散主题切换（`paper` / `autumn` / `night` / `phosphor`）

## 本地开发

```bash
npm install
npm run generate:content
npm run dev
```

> 如果本地使用代理访问 GitHub，可通过 `NODE_USE_ENV_PROXY=1 npm run generate:content` 刷新数据。

## 常用终端命令

| 命令 | 说明 |
| --- | --- |
| `help` | 查看命令速查表（支持点击执行） |
| `whoami` / `neofetch` | 输出个人名片与系统概览 |
| `resume` / `resume --print` | 展示个人简历，支持一键导出 A4 排版 PDF / 复制与下载 Markdown |
| `cat resume.md` | 输出纯文本 Markdown 简历（配置文件位于 `config/resume.ts`） |
| `gh` / `gh --monthly` | 展示 52 周 GitHub Commit 热力图或月度柱状图 |
| `git log [-n 5]` | 查看近期 Commit 记录 |
| `repos [--sort=stars] [--lang=Go]` | 展示与筛选公开仓库 |
| `blog` | 查看最近博客文章 |
| `grep <keyword>` | 全文检索仓库、Commit 与文章并高亮命中词 |
| `ls` / `cd` / `cat` / `tree` / `pwd` | 浏览虚拟只读文件系统（`~`、`~/repos`、`~/blog`） |
| `theme [paper\|autumn\|night\|phosphor]` | 切换终端配色主题 |
| `open <github\|blog\|x\|repo>` | 在新标签页打开目标链接 |
| `clear` / `reset` | 清屏或重置回完整默认视图 |

快捷键：`/` 聚焦命令行 · `Tab` 补全 · `↑↓` 历史记录 · `Ctrl+L` 清屏 · `Ctrl+C` 中断 · `⌘K / Ctrl+K` 模糊命令面板。

## 数据同步机制

[scripts/generate-content.mjs](./scripts/generate-content.mjs) 汇总生成强类型静态数据文件 `data/site-data.ts`，由 [.github/workflows/refresh-content.yml](./.github/workflows/refresh-content.yml) 每 12 小时自动刷新一次（零前端 API 限流）：

1. **GitHub Contributions 日历**：优先通过 GraphQL API（Actions 内置 `GITHUB_TOKEN`），无 Token 时自动降级解析公开贡献页 HTML。
2. **个人统计、仓库与近期 Commit**：优先 GitHub REST API，限流时自动降级解析公开页面 HTML 与仓库 Atom Commit Feed。
3. **博客时间线**：解析 `config/profile.ts` 中 `blogUrl` 的时间线数据。

## Fork 自定义

优先修改 [config/profile.ts](./config/profile.ts) 中的个人信息与 `handle`，然后执行 `npm run generate:content` 即可；详情见 [PROFILE.md](./PROFILE.md)。
