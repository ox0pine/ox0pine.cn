import React, { useMemo, useState } from 'react';
import { resumeConfig } from '../../config/resume';
import type { SiteData } from '@/types/site';
import { buildResumeMarkdown } from '@/utils/resumeMarkdown';

interface ResumeBlockProps {
  data: SiteData;
  printSheet?: boolean;
}

function renderWithPlaceholders(text: string): React.ReactNode {
  const parts = text.split(/(\[待(?:补充|确认)[^\]]*\])/g);
  return parts.map((part, idx) =>
    part.startsWith('[待') && part.endsWith(']') ? (
      <span key={idx} className="resume-placeholder">
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

const ResumeDocument: React.FC<{ data: SiteData }> = ({ data }) => {
  const r = resumeConfig;

  return (
    <div className="resume-doc">
      {/* Header */}
      <header className="resume-head">
        <div className="resume-head-main">
          <div className="resume-name-row">
            <h1 className="resume-name">{renderWithPlaceholders(r.name)}</h1>
            <span className="neofetch-handle">@{r.handle}</span>
            <span className="resume-role-pill">{r.targetRole}</span>
            {r.location && (
              <span className="resume-entry-period">期望城市：{r.location}</span>
            )}
          </div>
          <p className="resume-tagline">
            {r.tagline}
            {r.availability ? ` · ${r.availability}` : ''}
          </p>
        </div>

        <div className="resume-contact-grid">
          <span>
            <strong>Email:</strong>{' '}
            {r.contact.email.includes('[待') ? (
              renderWithPlaceholders(r.contact.email)
            ) : (
              <a href={`mailto:${r.contact.email}`} className="spec-link">
                {r.contact.email}
              </a>
            )}
          </span>
          <span>
            <strong>GitHub:</strong>{' '}
            <a href={r.contact.github} target="_blank" rel="noopener noreferrer" className="spec-link">
              github.com/{r.handle}
            </a>
          </span>
          <span>
            <strong>Home:</strong>{' '}
            <a href={r.contact.site} target="_blank" rel="noopener noreferrer" className="spec-link">
              {r.contact.site.replace(/^https?:\/\//, '')}
            </a>
          </span>
          <span>
            <strong>Blog:</strong>{' '}
            <a href={r.contact.blog} target="_blank" rel="noopener noreferrer" className="spec-link">
              {r.contact.blog.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </a>
          </span>
        </div>

        <div className="resume-live-strip">
          <span>
            <strong>{data.contributions.total.toLocaleString()}</strong> GitHub commits / yr
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong>★ {data.github.totalStars}</strong> total stars
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong>{data.contributions.longestStreak}d</strong> longest streak
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong>{data.github.publicRepos}</strong> public repos
          </span>
        </div>
      </header>

      {/* Summary */}
      {r.summary && (
        <section className="resume-section">
          <h2 className="resume-section-title">个人简介 · SUMMARY</h2>
          <p className="resume-summary">{renderWithPlaceholders(r.summary)}</p>
        </section>
      )}

      {/* Education */}
      {r.education.length > 0 && (
        <section className="resume-section">
          <h2 className="resume-section-title">01 / 教育背景 · EDUCATION</h2>
          <div className="resume-entries">
            {r.education.map((edu, idx) => (
              <div key={idx} className="resume-entry">
                <div className="resume-entry-top">
                  <div>
                    <span className="resume-entry-title">{renderWithPlaceholders(edu.school)}</span>
                    <span className="resume-entry-sub"> · {renderWithPlaceholders(edu.degree)}</span>
                  </div>
                  <span className="resume-entry-period">{renderWithPlaceholders(edu.period)}</span>
                </div>
                <ul className="resume-bullets">
                  {edu.highlights.map((h, i) => (
                    <li key={i}>{renderWithPlaceholders(h)}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Core Projects */}
      <section className="resume-section">
        <h2 className="resume-section-title">02 / 核心工程项目 · SELECTED PROJECTS</h2>
        <div className="resume-entries">
          {r.projects.map((proj) => (
            <article key={proj.name} className="resume-entry">
              <div className="resume-entry-top">
                <div className="resume-proj-head">
                  <a
                    href={proj.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="resume-entry-title spec-link"
                  >
                    {proj.name}
                  </a>
                  {proj.badge && <span className="resume-badge">{proj.badge}</span>}
                  <span className="resume-entry-sub">— {proj.role}</span>
                </div>
                <span className="resume-entry-period">{proj.period}</span>
              </div>

              <div className="resume-stack-row">
                {proj.stack.map((tech) => (
                  <span key={tech} className="resume-tech-tag">
                    {tech}
                  </span>
                ))}
              </div>

              <p className="resume-entry-summary">{proj.summary}</p>
              <ul className="resume-bullets">
                {proj.bullets.map((bullet, idx) => (
                  <li key={idx}>{bullet}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Experience */}
      {r.experience.length > 0 && (
        <section className="resume-section">
          <h2 className="resume-section-title">04 / 实习与工作经历 · EXPERIENCE</h2>
          <div className="resume-entries">
            {r.experience.map((exp, idx) => (
              <div key={idx} className="resume-entry">
                <div className="resume-entry-top">
                  <div>
                    <span className="resume-entry-title">{renderWithPlaceholders(exp.company)}</span>
                    <span className="resume-entry-sub"> — {renderWithPlaceholders(exp.role)}</span>
                  </div>
                  <span className="resume-entry-period">{renderWithPlaceholders(exp.period)}</span>
                </div>
                <ul className="resume-bullets">
                  {exp.bullets.map((b, i) => (
                    <li key={i}>{renderWithPlaceholders(b)}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Skills */}
      <section className="resume-section">
        <h2 className="resume-section-title">03 / 技术能力 · TECHNICAL SKILLS</h2>
        <div className="resume-skills-grid">
          {r.skills.map((group) => (
            <div key={group.category} className="resume-skill-row">
              <span className="resume-skill-cat">{group.category}</span>
              <span className="resume-skill-items">{group.items.join(' · ')}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Publications */}
      {r.publications.length > 0 && (
        <section className="resume-section">
          <h2 className="resume-section-title">04 / 研究课题与论文 · RESEARCH &amp; PUBLICATIONS</h2>
          <div className="resume-entries">
            {r.publications.map((pub, idx) => (
              <div key={idx} className="resume-entry">
                <div className="resume-entry-top">
                  <span className="resume-entry-title">
                    {pub.href ? (
                      <a
                        href={pub.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="spec-link"
                      >
                        {pub.title}
                      </a>
                    ) : (
                      pub.title
                    )}
                  </span>
                  <span className="resume-entry-period">{pub.year}</span>
                </div>
                <div className="resume-pub-meta">
                  <span>{pub.venue}</span>
                  {pub.note && <span> · {renderWithPlaceholders(pub.note)}</span>}
                </div>
                {pub.details && <p className="resume-entry-summary">{pub.details}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Open Source & Writing */}
      {r.writingAndCommunity.length > 0 && (
        <section className="resume-section">
          <h2 className="resume-section-title">05 / 开源与技术写作 · OPEN SOURCE &amp; WRITING</h2>
          <ul className="resume-bullets">
            {r.writingAndCommunity.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export const ResumeBlock: React.FC<ResumeBlockProps> = ({ data, printSheet = false }) => {
  const [copied, setCopied] = useState(false);

  const markdown = useMemo(() => buildResumeMarkdown(resumeConfig, data), [data]);

  if (printSheet) {
    return (
      <div className="resume-print-only" aria-hidden="true">
        <ResumeDocument data={data} />
      </div>
    );
  }

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = markdown;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${resumeConfig.handle}-resume.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="resume-panel">
      <div className="resume-toolbar">
        <div className="resume-toolbar-meta">
          <span className="status-dot" aria-hidden="true" />
          <span>~/resume.md</span>
          <span style={{ color: 'var(--ink-faint)' }}>·</span>
          <span>AI Agent / 大模型应用开发实习</span>
        </div>

        <div className="resume-toolbar-actions">
          <button
            type="button"
            className="chrome-btn"
            onClick={() => window.print()}
            title="调用浏览器打印并保存为 A4 PDF"
          >
            <span>打印 / 导出 PDF</span>
          </button>
          <button type="button" className="chrome-btn" onClick={handleCopyMarkdown}>
            <span>{copied ? '已复制 Markdown ✓' : '复制 Markdown'}</span>
          </button>
          <button type="button" className="chrome-btn" onClick={handleDownloadMarkdown}>
            <span>下载 .md</span>
          </button>
        </div>
      </div>

      <ResumeDocument data={data} />
    </div>
  );
};
