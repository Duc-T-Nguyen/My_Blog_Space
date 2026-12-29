import { Link } from 'react-router-dom';
import './About.css';

const ABOUT_SECTIONS = [
    {
        title: 'What is this Project About?',
        body: 'My Blog Space is a lightweight, Markdown-driven personal blog built with React and Vite. It is designed to keep writing frictionless—posts can be drafted, previewed, edited, and exported as clean Markdown files without needing a separate CMS or backend.',
    },
    {
        title: 'About Me',
        body: 'I am a software developer who enjoys building clean web interfaces, exploring modern developer tooling, and documenting lessons learned along the way. This space serves as both a digital notebook and a showcase for ongoing projects.',
    },
    {
        title: 'Writing Focus & Resources',
        body: 'Articles here focus on React & frontend architecture, Vite workflows, practical security habits for web apps, and project deep-dives. Use the links below to browse the archive, write a new post, or explore featured builds.',
        internalLinks: [
            { label: 'Search and Edit Archive', to: '/ContentPage' },
            { label: 'Write a New Post', to: '/add-post' },
            { label: 'Browse Portfolio', to: '/Portfolio' },
        ],
    },
    {
        title: 'Connect & Open-Source Stack',
        body: 'Built with React 19, React Router, Vite, react-markdown, remark-gfm, and Vitest. The full source code and security policy are available on GitHub.',
        externalLinks: [
            {
                label: 'GitHub Repository ↗',
                href: 'https://github.com/Duc-T-Nguyen/My_Blog_Space',
            },
            {
                label: 'Security Policy ↗',
                href: 'https://github.com/Duc-T-Nguyen/My_Blog_Space/blob/main/SECURITY.md',
            },
        ],
    },
];

export default function About() {
    return (
        <main className="about_page">
            <header className="about_intro">
                <h1 className="about_header">About Us</h1>
                <p className="about_subtitle">
                    The story behind My Blog Space, what I write about, and the tools powering it.
                </p>
            </header>

            <section className="about_grid" aria-label="About sections">
                {ABOUT_SECTIONS.map((section) => (
                    <article key={section.title} className="about_card">
                        <h2 className="about_card_title">{section.title}</h2>
                        <p className="about_card_body">{section.body}</p>

                        {section.internalLinks && (
                            <div className="about_links">
                                {section.internalLinks.map((item) => (
                                    <Link key={item.to} to={item.to} className="about_link_pill">
                                        {item.label} →
                                    </Link>
                                ))}
                            </div>
                        )}

                        {section.externalLinks && (
                            <div className="about_links">
                                {section.externalLinks.map((item) => (
                                    <a
                                        key={item.href}
                                        href={item.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="about_link_pill"
                                    >
                                        {item.label}
                                    </a>
                                ))}
                            </div>
                        )}
                    </article>
                ))}
            </section>
        </main>
    );
}
