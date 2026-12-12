export interface ResumeEducation {
  school: string;
  major: string;
  degree: string;
  period: string;
}

export interface ResumeEducationHighlight {
  label: string;
  content: string;
}

export interface ResumeExperience {
  company: string;
  role: string;
  period: string;
  location?: string;
  bullets: string[];
  isPlaceholder?: boolean;
}

export interface ResumeProject {
  name: string;
  role: string;
  period: string;
  stack: string[];
  href: string;
  badge?: string;
  summary: string;
  bullets: string[];
}

export interface ResumeSkillGroup {
  category: string;
  items: string[];
}

export interface ResumePublication {
  title: string;
  venue: string;
  year: string;
  href?: string;
  note?: string;
  details?: string;
}

export interface ResumeConfig {
  name: string;
  handle: string;
  targetRole: string;
  availability?: string;
  location?: string;
  tagline: string;
  contact: {
    email: string;
    github: string;
    blog: string;
    site: string;
  };
  summary?: string;
  education: ResumeEducation[];
  educationHighlights: ResumeEducationHighlight[];
  experience: ResumeExperience[];
  projects: ResumeProject[];
  publications: ResumePublication[];
  skills: ResumeSkillGroup[];
}
