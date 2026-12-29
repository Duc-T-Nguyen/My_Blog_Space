import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllRepos } from '../data/repos.js';
import { getThreadPostCount } from '../utils/threads.js';
import './Portfolio.css';

function Portfolio() {
  const repos = getAllRepos();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const counts = new Map();
    for (const repo of repos) {
      counts.set(repo.category, (counts.get(repo.category) || 0) + 1);
    }
    return [['All', repos.length], ...Array.from(counts.entries())];
  }, [repos]);

  const filteredRepos = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return repos.filter((repo) => {
      if (selectedCategory !== 'All' && repo.category !== selectedCategory) {
        return false;
      }
      if (!normalized) return true;
      const haystack = [
        repo.name,
        repo.displayName,
        repo.description,
        repo.language,
        repo.category,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [repos, query, selectedCategory]);

  return (
    <main className="portfolio_page">
      <header className="portfolio_header">
        <h1 className="portfolio_title">Portfolio</h1>
        <p className="portfolio_subtitle">
          All {repos.length} repositories — open any repo to view or add to its dedicated post thread.
        </p>
      </header>

      <section className="portfolio_controls" aria-label="Filter repositories">
        <input
          type="search"
          className="portfolio_search_input"
          aria-label="Search repositories"
          placeholder="Search repos by name, language, or topic..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="portfolio_categories" role="group" aria-label="Filter by category">
          {categories.map(([category, count]) => (
            <button
              key={category}
              type="button"
              className={`portfolio_cat_pill ${
                selectedCategory === category ? 'portfolio_cat_pill_active' : ''
              }`}
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
            >
              {category} ({count})
            </button>
          ))}
        </div>

        <div className="portfolio_results_bar">
          <span>
            Showing {filteredRepos.length} of {repos.length} repositories
          </span>
          {(query.trim() || selectedCategory !== 'All') && (
            <button
              type="button"
              className="portfolio_clear_btn"
              onClick={() => {
                setQuery('');
                setSelectedCategory('All');
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {filteredRepos.length === 0 ? (
        <section className="portfolio_empty">
          <h2>No matching repositories</h2>
          <p>Try a different keyword or reset the category filter.</p>
        </section>
      ) : (
        <section className="portfolio_grid" aria-label="Projects">
          {filteredRepos.map((repo) => {
            const postCount = getThreadPostCount(repo.slug);
            return (
              <article key={repo.slug} className="project_card">
                <div className="project_card_top">
                  <div>
                    <h2 className="project_title">{repo.displayName}</h2>
                    <span className="project_repo_name">{repo.name}</span>
                  </div>
                  <span className="project_status">{repo.language}</span>
                </div>

                <p className="project_description">{repo.description}</p>

                <div className="project_meta_row">
                  <span className="project_tech_badge">{repo.category}</span>
                  <span className="project_thread_count">
                    {postCount} {postCount === 1 ? 'post' : 'posts'} in thread
                  </span>
                </div>

                <div className="project_actions">
                  <a
                    href={repo.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project_link project_link_secondary"
                  >
                    GitHub ↗
                  </a>
                  <Link
                    to={`/portfolio/${repo.slug}`}
                    className="project_link project_link_primary"
                    aria-label={`Open thread for ${repo.displayName}`}
                  >
                    Open Thread →
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

export default Portfolio;
