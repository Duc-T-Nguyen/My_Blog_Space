import { Link } from 'react-router-dom';
import './Portfolio.css';

const PROJECTS = [
  {
    id: 'my-blog-space',
    title: 'My Blog Space',
    status: 'Active',
    description:
      'A personal Markdown-driven blog built with React and Vite. Supports dynamic post routes, an in-app Markdown editor with read-only preview, full-text search, tag/year archive filtering, and a persisted light/dark theme.',
    tech: ['React 19', 'Vite 6', 'React Router', 'Markdown', 'Vitest'],
    repoUrl: 'https://github.com/Duc-T-Nguyen/My_Blog_Space',
    postSlug: 'building-with-react-and-vite',
    postLabel: 'Architecture write-up',
  },
  {
    id: 'markdown-studio',
    title: 'In-Browser Markdown Publishing Flow',
    status: 'Featured',
    description:
      'Zero-backend authoring workflow that pairs live Markdown editing and safe read-only preview with one-click .md frontmatter export for Git-based static publishing.',
    tech: ['react-markdown', 'remark-gfm', 'YAML Frontmatter', 'LocalStorage'],
    repoUrl: 'https://github.com/Duc-T-Nguyen/My_Blog_Space',
    postSlug: 'welcome-to-my-blog-space',
    postLabel: 'How publishing works',
  },
  {
    id: 'frontend-security-baseline',
    title: 'Static React Security Baseline',
    status: 'Open Source',
    description:
      'A lightweight security checklist and repository policy for personal frontend apps covering safe Markdown rendering, external link hardening, and automated dependency audits.',
    tech: ['Security Policy', 'XSS Prevention', 'npm audit', 'React'],
    repoUrl: 'https://github.com/Duc-T-Nguyen/My_Blog_Space/blob/main/SECURITY.md',
    postSlug: 'frontend-security-checklist',
    postLabel: 'Security checklist post',
  },
];

function Portfolio() {
  return (
    <main className="portfolio_page">
      <header className="portfolio_header">
        <h1 className="portfolio_title">Portfolio</h1>
        <p className="portfolio_subtitle">
          Selected projects, engineering notes, and deep-dive write-ups.
        </p>
      </header>

      <section className="portfolio_grid" aria-label="Projects">
        {PROJECTS.map((project) => (
          <article key={project.id} className="project_card">
            <div className="project_card_top">
              <h2 className="project_title">{project.title}</h2>
              <span className="project_status">{project.status}</span>
            </div>

            <p className="project_description">{project.description}</p>

            <div className="project_tech_list" aria-label="Tech stack">
              {project.tech.map((item) => (
                <span key={item} className="project_tech_badge">
                  {item}
                </span>
              ))}
            </div>

            <div className="project_actions">
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project_link project_link_secondary"
                >
                  View on GitHub ↗
                </a>
              )}
              {project.postSlug && (
                <Link
                  to={`/posts/${project.postSlug}`}
                  className="project_link project_link_primary"
                >
                  {project.postLabel || 'Read write-up'} →
                </Link>
              )}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

export default Portfolio;
