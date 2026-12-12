import type { ResumeConfig } from '@/types/resume';
import type { SiteData } from '@/types/site';

export function buildResumeMarkdown(resume: ResumeConfig, data: SiteData): string {
  const lines: string[] = [];

  lines.push(`# ${resume.name} (${resume.handle})`);
  lines.push(
    `**${resume.targetRole}**${resume.location ? ` · 期望城市：${resume.location}` : ''}${resume.availability ? ` · ${resume.availability}` : ''}`
  );
  lines.push(`> ${resume.tagline}`);
  lines.push('');
  lines.push(`- Email: ${resume.contact.email}`);
  lines.push(
    `- GitHub: ${resume.contact.github} (${data.contributions.total.toLocaleString()} commits/yr · ★ ${data.github.totalStars} stars · ${data.contributions.longestStreak}d streak)`
  );
  lines.push(`- Site: ${resume.contact.site} | Blog: ${resume.contact.blog}`);
  lines.push('');

  if (resume.summary) {
    lines.push('## 个人简介');
    lines.push(resume.summary);
    lines.push('');
  }

  if (resume.education.length > 0) {
    lines.push('## 教育背景');
    for (const edu of resume.education) {
      lines.push(`### ${edu.school} — ${edu.degree} (${edu.period})`);
      for (const h of edu.highlights) {
        lines.push(`- ${h}`);
      }
      lines.push('');
    }
  }

  if (resume.projects.length > 0) {
    lines.push('## 核心工程项目');
    for (const proj of resume.projects) {
      const badge = proj.badge ? ` [${proj.badge}]` : '';
      lines.push(`### ${proj.name}${badge} — ${proj.role} (${proj.period})`);
      lines.push(`- 链接：${proj.href} | 技术栈：${proj.stack.join(' / ')}`);
      lines.push(`- 概述：${proj.summary}`);
      for (const b of proj.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push('');
    }
  }

  if (resume.experience.length > 0) {
    lines.push('## 实习 / 工作经历');
    for (const exp of resume.experience) {
      lines.push(`### ${exp.company} — ${exp.role} (${exp.period})`);
      for (const b of exp.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push('');
    }
  }

  if (resume.skills.length > 0) {
    lines.push('## 技术栈');
    for (const group of resume.skills) {
      lines.push(`- **${group.category}**：${group.items.join('、')}`);
    }
    lines.push('');
  }

  if (resume.publications.length > 0) {
    lines.push('## 研究课题与论文');
    for (const pub of resume.publications) {
      lines.push(`- **${pub.title}** — *${pub.venue}*, ${pub.year}`);
      if (pub.note) lines.push(`  - ${pub.note}`);
      if (pub.details) lines.push(`  - ${pub.details}`);
      if (pub.href) lines.push(`  - Code: ${pub.href}`);
    }
    lines.push('');
  }

  if (resume.writingAndCommunity.length > 0) {
    lines.push('## 开源活跃度与技术写作');
    for (const item of resume.writingAndCommunity) {
      lines.push(`- ${item}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}
