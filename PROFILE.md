# Fork 修改说明

如果你想把这个终端主页改成自己的，优先修改：`config/profile.ts`

主要字段：

- `siteName`：站点显示名称
- `author`：作者名
- `handle`：GitHub 用户名（用于自动抓取 Commit 日历、仓库与近期提交）
- `host`：终端提示符主机名（显示为 `handle@host:~$`）
- `siteUrl`：部署后的正式域名
- `blogUrl`：博客地址
- `githubUrl`：GitHub 主页
- `twitterUrl`：X / Twitter 地址
- `avatarUrl` / `faviconPath`：头像与站点图标路径
- `defaultTheme`：默认终端主题（`paper` | `autumn` | `night` | `phosphor`）
- `limits`：文章、仓库、近期 Commit 与语言统计展示条数

修改完成后执行：

```bash
npm run generate:content
npm run build
```

推荐 Fork 后直接部署到 **Vercel**，并开启仓库的 GitHub Actions 定时同步。
