import type { ResumeConfig } from '../src/types/resume';
import { profile } from './profile';

/**
 * 简历单文件配置（同步驱动终端 `resume` 视图、`cat resume.md` 与 A4 打印 PDF）
 */
export const resumeConfig: ResumeConfig = {
  name: '秋风飘起黄叶落',
  handle: profile.handle,
  targetRole: 'AI Agent 开发 / 大模型应用开发实习',
  availability: '随时到岗 · 每周 5 天 · 至少 6 个月',
  location: '北京 / 西安 / 上海',
  tagline: '专注 AI Agent 工具编排、MCP / LSP 工程化与跨平台原生开发工具',
  contact: {
    email: 'ox0pine@gmail.com',
    github: profile.githubUrl,
    blog: profile.blogUrl,
    site: profile.siteUrl,
  },
  summary:
    '西安电子科技大学电子科学与技术硕士在读（推免），兼具高强度全栈工程落地能力与 SCI 1区 TOP 科研背景。独立设计与开源了对话式 AI 网页监控系统 WebMonitor-Agent、基于 LSP 与无外网 Docker 沙箱的自托管 Coding Agent（RepoPilot），以及三端原生多窗格编辑器 Mojian（85 Stars、3.1k 下载、入选 MyGo 官方展示）；具备 vLLM / TensorFold / RoCE 双机 TP 等大模型推理服务化经验。',
  education: [
    {
      school: '西安电子科技大学',
      degree: '电子科学与技术 · 硕士（推免）',
      period: '2025.09 – 2028.06',
      location: '西安',
      highlights: [
        '核心课程：算法设计技术与方法、大模型与生成式人工智能、计算智能技术、数字信号处理。',
        '竞赛奖项：第二十二届中国研究生数学建模竞赛国家级三等奖；第二十一届全国大学生信息安全与对抗技术竞赛国家级二等奖；第十四届全国大学生数学建模竞赛省级一等奖。',
      ],
    },
    {
      school: '燕山大学',
      degree: '电子科学与技术 · 学士',
      period: '2021.09 – 2025.06',
      highlights: ['个人荣誉：河北省优秀毕业生、多次获得校级一等奖学金、优秀学生干部。'],
    },
  ],
  experience: [],
  projects: [
    {
      name: 'WebMonitor-Agent',
      role: '对话式 AI 网页监控系统与 MCP Server',
      period: '2026',
      stack: [
        'OpenAI Agents SDK',
        'MCP',
        'Next.js',
        'FastAPI',
        'PostgreSQL',
        'Playwright (seccomp)',
        'MinIO',
        'Docker / K8s',
      ],
      href: 'https://github.com/webmonitor',
      badge: '★ 25 · 270+ Tests',
      summary: '基于 OpenAI Agents SDK 与 Streamable HTTP MCP 构建的对话式网页监控配置与采集平台。',
      bullets: [
        'Agent 工具编排与防幻觉：基于 OpenAI Agents SDK 与 Next.js 构建对话式监控配置工作台，将页面探测、接口分析、请求重放与草稿保存拆分为独立工具；通过 Schema 强校验、真实试采预览与配置哈希二次确认，替代手写 XPath 并杜绝模型编造选择器。',
        'MCP 服务与安全边界：实现无状态 Streamable HTTP MCP Server，开放探测、试采与证据查询能力；以 PAT 分级 Scope 鉴权，对外部网页截断标记防提示词注入，并将高危变更与 Agent 权限隔离。',
        '混合采集与可靠调度：静态页与 JSON 接口走轻量 HTTP 采集，动态页启用带 seccomp 沙箱的 Playwright，全流量经 Squid 代理防 SSRF 且快照先存 MinIO 留痕；基于 FastAPI 与 PostgreSQL 行锁租约实现异步防重调度与告警重试，配套 270+ 测试及 Docker/K8s 部署。',
      ],
    },
    {
      name: 'RepoPilot',
      role: '基于 LSP 与 Docker 沙箱的自托管 Coding Agent',
      period: '2026',
      stack: ['FastAPI', 'PostgreSQL', 'Redis', 'Vue 3', 'LSP', 'Docker Sandbox', '550 Tests'],
      href: 'https://github.com/ox0pine/RepoPilot',
      badge: 'Self-Hosted Agent',
      summary: '面向 Issue 自动化交付的 Coding Agent 工作台，打通方案审批、LSP 语义修改与断网沙箱验证。',
      bullets: [
        '审批流与状态机：基于 FastAPI、PostgreSQL、Redis 与 Vue 3 构建 Issue 编码工作台，固定 commit SHA，串联方案审批、Diff 审阅与修复分支交付；以数据库锁与版本校验保障单活执行与状态一致。',
        'LSP 语义修改与验证：自动识别 Python/Node 依赖并初始化 LSP，驱动 Agent 结合检索与 LSP 定位修改点，经文件 SHA-256 校验防并发误改，修改后自动执行测试与静态检查并回传结果。',
        '断网沙箱与异常恢复：所有代码执行与测试均隔离在无外网 Docker 容器中，支持进程组限额终止与两阶段容器清理恢复，避免失控任务残留；构建覆盖真实容器场景的 550 项后端自动化测试。',
      ],
    },
    {
      name: 'Mojian（墨间）',
      role: '跨平台原生多窗格编辑器与终端工作台',
      period: '2026',
      stack: ['Go', 'MyGo', 'PTY Terminal', 'SSH Multiplexing', 'LSP', 'MCP UI Testing'],
      href: 'https://github.com/ox0pine/mojian',
      badge: '★ 85 · 3.1k Downloads',
      summary: '脱离 Electron 依赖的三端原生代码编辑器与终端工作台，入选 MyGo 官方展示。',
      bullets: [
        '原生架构与远程开发：基于 Go 与 MyGo 开发三端原生编辑器，脱离 Electron 依赖，在多窗格工作区整合代码编辑、终端、Git diff 与零配置 LSP；通过独立会话服务持久化常驻终端，并自研单条 SSH 复用协议承载远端终端与 LSP，支持增量部署与断线重连。',
        'MCP 测试与发布：基于 MCP 搭建无桌面 UI 回归测试，支持 Agent 读取控件树、交互并截图校验；配套 430+ 单测与三平台 CI 自动签名发布，累计下载 3.1k 次并入选 MyGo 官方展示。',
      ],
    },
  ],
  publications: [
    {
      title: 'One-Step Structured Latent Diffusion for Hyperspectral Image Super-Resolution (OSLD-HSISR)',
      venue: 'IEEE Transactions on Geoscience and Remote Sensing（SCI 1区 TOP，IF = 9.4）',
      year: '2026.03 – 2026.08',
      href: 'https://github.com/ox0pine/OSLD-HSISR',
      note: '学生一作 · 官方 PyTorch 开源实现',
      details:
        '针对高光谱超分扩散慢、潜空间易损光谱连续性问题，基于 PyTorch 设计关系式分组自编码器，显式建模组内、边界潜变量与全局记忆；冻结编解码器并结合教师蒸馏与光谱约束实现单步残差扩散，在 Chikusei 等三基准取得竞争力结果，Pavia Centre ×4 延迟 20.63 ms，较 20 步扩散提速 68×。',
    },
  ],
  skills: [
    {
      category: '语言与工具',
      items: ['Python', 'Go', 'TypeScript', 'JavaScript', 'Git', 'Linux', 'Docker', 'Kubernetes', 'CI/CD'],
    },
    {
      category: '开发与全栈',
      items: ['FastAPI', 'SQLAlchemy', 'PostgreSQL', 'React', 'Next.js', 'Vue 3', 'Redis', 'MinIO', 'Nginx'],
    },
    {
      category: 'AI 与 Agent',
      items: ['OpenAI Agents SDK', 'Function Calling', 'MCP', 'Skill', '防幻觉与安全边界', 'Playwright', 'PyTorch'],
    },
    {
      category: '推理部署',
      items: ['vLLM', 'TensorFold', 'RoCE 双机 TP', 'DeepSeek-V4.1-Flash 等模型服务化部署'],
    },
  ],
  writingAndCommunity: [
    '近一年 GitHub 累计 1,479 次提交、最长连续提交 46 天，公开仓库累计 191+ Stars。',
    '在个人博客 blog.ox0pine.cn 持续沉淀工程实践，涵盖 OMP 15+ Agent Skills、GitHub Actions 自动化内容管线、Cloudflare Tunnel 与桌面编辑器工程复盘。',
  ],
};
