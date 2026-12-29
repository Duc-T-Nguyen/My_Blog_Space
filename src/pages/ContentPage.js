import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Cardmodule from '../components/Cardmodule.js';
import { getAllPosts } from '../utils/posts.js';
import './ContentPage.css';

function formatArchiveGroup(dateStr) {
  if (!dateStr) return 'Undated';
  const match = dateStr.match(/^(\d{4})-(\d{2})/);
  if (!match) return dateStr.slice(0, 4) || 'Undated';
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const dateObj = new Date(Date.UTC(year, monthIndex, 1));
  if (Number.isNaN(dateObj.getTime())) return String(year);
  return dateObj.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function getPostYear(dateStr) {
  const match = (dateStr || '').match(/^(\d{4})/);
  return match ? match[1] : 'Undated';
}

function ContentPage() {
  const posts = getAllPosts();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTag = searchParams.get('tag') || '';

  const [query, setQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  const allTags = useMemo(() => {
    const counts = new Map();
    for (const post of posts) {
      for (const tag of post.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [posts]);

  const allYears = useMemo(() => {
    const years = new Set(posts.map((post) => getPostYear(post.date)));
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [posts]);

  const handleTagSelect = (tag) => {
    const nextParams = new URLSearchParams(searchParams);
    if (!tag || tag === selectedTag) {
      nextParams.delete('tag');
    } else {
      nextParams.set('tag', tag);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleClearFilters = () => {
    setQuery('');
    setSelectedYear('all');
    if (selectedTag) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('tag');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const matching = posts.filter((post) => {
      if (selectedTag && !post.tags.includes(selectedTag)) {
        return false;
      }
      if (selectedYear !== 'all' && getPostYear(post.date) !== selectedYear) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const haystack = [
        post.title,
        post.summary,
        post.content,
        ...post.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });

    return [...matching].sort((a, b) => {
      const cmp = (a.date || '').localeCompare(b.date || '');
      return sortOrder === 'newest' ? -cmp : cmp;
    });
  }, [posts, query, selectedTag, selectedYear, sortOrder]);

  const archiveGroups = useMemo(() => {
    const groups = new Map();
    for (const post of filteredPosts) {
      const label = formatArchiveGroup(post.date);
      if (!groups.has(label)) {
        groups.set(label, []);
      }
      groups.get(label).push(post);
    }
    return Array.from(groups.entries());
  }, [filteredPosts]);

  const hasActiveFilters = Boolean(
    query.trim() || selectedTag || selectedYear !== 'all'
  );

  return (
    <main className="content_page">
      <header className="content_header">
        <h1 className="content_title">Search and Edit</h1>
        <p className="content_subtitle">
          Search posts, filter by tag or year, browse the archive, and edit articles.
        </p>
      </header>

      <section className="content_controls" aria-label="Filter and search posts">
        <div className="content_controls_row">
          <div className="search_box">
            <input
              type="search"
              className="content_search_input"
              aria-label="Search posts"
              placeholder="Search by title, keyword, or tag..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="archive_selects">
            <label className="select_label">
              <span>Year</span>
              <select
                className="content_select"
                aria-label="Filter by year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                <option value="all">All years</option>
                {allYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>

            <label className="select_label">
              <span>Sort</span>
              <select
                className="content_select"
                aria-label="Sort posts"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
          </div>
        </div>

        {allTags.length > 0 && (
          <div className="tag_filter_bar" role="group" aria-label="Filter by tag">
            <button
              type="button"
              className={`tag_pill ${!selectedTag ? 'tag_pill_active' : ''}`}
              aria-pressed={!selectedTag}
              onClick={() => handleTagSelect('')}
            >
              All ({posts.length})
            </button>
            {allTags.map(([tag, count]) => (
              <button
                key={tag}
                type="button"
                className={`tag_pill ${selectedTag === tag ? 'tag_pill_active' : ''}`}
                aria-pressed={selectedTag === tag}
                onClick={() => handleTagSelect(tag)}
              >
                #{tag} ({count})
              </button>
            ))}
          </div>
        )}

        <div className="results_bar">
          <span>
            Showing {filteredPosts.length} of {posts.length}{' '}
            {posts.length === 1 ? 'post' : 'posts'}
            {selectedTag ? ` tagged #${selectedTag}` : ''}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              className="clear_filters_btn"
              onClick={handleClearFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {archiveGroups.length === 0 ? (
        <section className="content_empty">
          <h2>No matching posts</h2>
          <p>Try a different search term or clear your active filters.</p>
          {hasActiveFilters && (
            <button
              type="button"
              className="clear_filters_btn"
              onClick={handleClearFilters}
            >
              Reset filters
            </button>
          )}
        </section>
      ) : (
        <div className="archive_groups">
          {archiveGroups.map(([groupLabel, groupPosts]) => (
            <section
              key={groupLabel}
              className="archive_section"
              aria-label={`Archive ${groupLabel}`}
            >
              <div className="archive_section_header">
                <h2 className="archive_section_title">{groupLabel}</h2>
                <span className="archive_section_count">
                  {groupPosts.length} {groupPosts.length === 1 ? 'post' : 'posts'}
                </span>
              </div>
              <div className="card_container archive_card_grid">
                {groupPosts.map((post) => (
                  <Cardmodule
                    key={post.slug}
                    to={`/posts/${post.slug}`}
                    editTo={`/edit-post/${post.slug}`}
                    title={post.title}
                    description={post.summary}
                    date={post.date}
                    readTime={post.readTime}
                    tags={post.tags}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

export default ContentPage;
