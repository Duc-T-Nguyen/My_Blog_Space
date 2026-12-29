import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Cardmodule from '../components/Cardmodule.js';
import { deletePost, getAllPosts } from '../utils/posts.js';
import { deleteThreadPost, getAllThreadFeedPosts } from '../utils/threads.js';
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

function groupByArchive(items) {
  const groups = new Map();
  for (const item of items) {
    const label = formatArchiveGroup(item.date);
    if (!groups.has(label)) {
      groups.set(label, []);
    }
    groups.get(label).push(item);
  }
  return Array.from(groups.entries());
}

function ContentPage() {
  const [generalPosts, setGeneralPosts] = useState(() => getAllPosts());
  const [threadPosts, setThreadPosts] = useState(() => getAllThreadFeedPosts());
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTag = searchParams.get('tag') || '';

  const [query, setQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [postScope, setPostScope] = useState('all');

  const handleDeleteGeneralPost = (slug) => {
    deletePost(slug);
    setGeneralPosts(getAllPosts());
  };

  const handleDeleteThreadPost = (repoSlug, postId) => {
    deleteThreadPost(repoSlug, postId);
    setThreadPosts(getAllThreadFeedPosts());
  };

  const allCombined = useMemo(
    () => [...generalPosts, ...threadPosts],
    [generalPosts, threadPosts]
  );

  const allTags = useMemo(() => {
    const counts = new Map();
    for (const post of allCombined) {
      for (const tag of post.tags || []) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allCombined]);

  const allYears = useMemo(() => {
    const years = new Set(allCombined.map((post) => getPostYear(post.date)));
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [allCombined]);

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
    setPostScope('all');
    if (selectedTag) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('tag');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const filterAndSort = (items) => {
    const normalizedQuery = query.trim().toLowerCase();

    const matching = items.filter((item) => {
      if (selectedTag && !(item.tags || []).includes(selectedTag)) {
        return false;
      }
      if (selectedYear !== 'all' && getPostYear(item.date) !== selectedYear) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const haystack = [
        item.title,
        item.summary,
        item.content,
        item.repoName || '',
        ...(item.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });

    return [...matching].sort((a, b) => {
      const cmp = (a.date || '').localeCompare(b.date || '');
      return sortOrder === 'newest' ? -cmp : cmp;
    });
  };

  const filteredGeneral = useMemo(
    () => (postScope === 'thread' ? [] : filterAndSort(generalPosts)),
    [generalPosts, query, selectedTag, selectedYear, sortOrder, postScope]
  );

  const filteredThread = useMemo(
    () => (postScope === 'general' ? [] : filterAndSort(threadPosts)),
    [threadPosts, query, selectedTag, selectedYear, sortOrder, postScope]
  );

  const generalArchiveGroups = useMemo(
    () => groupByArchive(filteredGeneral),
    [filteredGeneral]
  );

  const threadArchiveGroups = useMemo(
    () => groupByArchive(filteredThread),
    [filteredThread]
  );

  const totalShown = filteredGeneral.length + filteredThread.length;
  const totalCount = generalPosts.length + threadPosts.length;
  const hasActiveFilters = Boolean(
    query.trim() || selectedTag || selectedYear !== 'all' || postScope !== 'all'
  );

  return (
    <main className="content_page">
      <header className="content_header">
        <h1 className="content_title">Search and Edit</h1>
        <p className="content_subtitle">
          Search, filter, edit, or delete general posts and repository thread posts.
        </p>
      </header>

      <section className="content_controls" aria-label="Filter and search posts">
        <div className="content_controls_row">
          <div className="search_box">
            <input
              type="search"
              className="content_search_input"
              aria-label="Search posts"
              placeholder="Search by title, keyword, tag, or thread..."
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

        <div className="scope_filter_bar" role="group" aria-label="Filter by post type">
          <button
            type="button"
            className={`tag_pill ${postScope === 'all' ? 'tag_pill_active' : ''}`}
            aria-pressed={postScope === 'all'}
            onClick={() => setPostScope('all')}
          >
            All Sections ({totalCount})
          </button>
          <button
            type="button"
            className={`tag_pill ${postScope === 'general' ? 'tag_pill_active' : ''}`}
            aria-pressed={postScope === 'general'}
            onClick={() => setPostScope('general')}
          >
            General Posts ({generalPosts.length})
          </button>
          <button
            type="button"
            className={`tag_pill ${postScope === 'thread' ? 'tag_pill_active' : ''}`}
            aria-pressed={postScope === 'thread'}
            onClick={() => setPostScope('thread')}
          >
            Thread Posts ({threadPosts.length})
          </button>
        </div>

        {allTags.length > 0 && (
          <div className="tag_filter_bar" role="group" aria-label="Filter by tag">
            <button
              type="button"
              className={`tag_pill ${!selectedTag ? 'tag_pill_active' : ''}`}
              aria-pressed={!selectedTag}
              onClick={() => handleTagSelect('')}
            >
              All ({totalCount})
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
            Showing {totalShown} of {totalCount}{' '}
            {totalCount === 1 ? 'post' : 'posts'}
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

      {totalShown === 0 ? (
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
        <div className="separated_post_sections">
          {generalArchiveGroups.length > 0 && (
            <section
              className="post_category_section"
              aria-label="General posts section"
            >
              <div className="post_category_header">
                <h2 className="post_category_title">General Posts</h2>
                <span className="archive_section_count">
                  {filteredGeneral.length}{' '}
                  {filteredGeneral.length === 1 ? 'post' : 'posts'}
                </span>
              </div>

              <div className="archive_groups">
                {generalArchiveGroups.map(([groupLabel, groupPosts]) => (
                  <div key={`general-${groupLabel}`} className="archive_section">
                    <div className="archive_section_header">
                      <h3 className="archive_section_title">{groupLabel}</h3>
                      <span className="archive_section_count">
                        {groupPosts.length}{' '}
                        {groupPosts.length === 1 ? 'post' : 'posts'}
                      </span>
                    </div>
                    <div className="card_container archive_card_grid">
                      {groupPosts.map((post) => (
                        <Cardmodule
                          key={post.slug}
                          to={`/posts/${post.slug}`}
                          editTo={`/edit-post/${post.slug}`}
                          onDelete={() => handleDeleteGeneralPost(post.slug)}
                          title={post.title}
                          description={post.summary}
                          date={post.date}
                          readTime={post.readTime}
                          tags={post.tags}
                          badge="General Post"
                          badgeVariant="general"
                          actionLabel="Read post →"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {threadArchiveGroups.length > 0 && (
            <section
              className="post_category_section"
              aria-label="Thread posts section"
            >
              <div className="post_category_header">
                <h2 className="post_category_title">Thread Posts</h2>
                <span className="archive_section_count">
                  {filteredThread.length}{' '}
                  {filteredThread.length === 1 ? 'post' : 'posts'}
                </span>
              </div>

              <div className="archive_groups">
                {threadArchiveGroups.map(([groupLabel, groupPosts]) => (
                  <div key={`thread-${groupLabel}`} className="archive_section">
                    <div className="archive_section_header">
                      <h3 className="archive_section_title">{groupLabel}</h3>
                      <span className="archive_section_count">
                        {groupPosts.length}{' '}
                        {groupPosts.length === 1 ? 'post' : 'posts'}
                      </span>
                    </div>
                    <div className="card_container archive_card_grid">
                      {groupPosts.map((entry) => (
                        <Cardmodule
                          key={`${entry.repoSlug}-${entry.id}`}
                          to={`/portfolio/${entry.repoSlug}`}
                          editTo={`/edit-thread-post/${entry.repoSlug}/${entry.id}`}
                          onDelete={() =>
                            handleDeleteThreadPost(entry.repoSlug, entry.id)
                          }
                          title={entry.title}
                          description={entry.summary}
                          date={entry.date}
                          readTime={entry.readTime}
                          tags={entry.tags}
                          badge={`Thread: ${entry.repoName}`}
                          badgeVariant="thread"
                          actionLabel="Read in thread →"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}

export default ContentPage;
