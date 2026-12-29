import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AttachmentList from '../components/AttachmentList.js';
import AttachmentManager from '../components/AttachmentManager.js';
import MarkdownRenderer from '../components/MarkdownRenderer.js';
import { getRepoBySlug } from '../data/repos.js';
import {
  addThreadPost,
  deleteThreadPost,
  getThreadPosts,
} from '../utils/threads.js';
import './PostPage.css';
import './RepoThread.css';

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function RepoThread() {
  const { slug } = useParams();
  const repo = getRepoBySlug(slug);

  const [chain, setChain] = useState(() => (repo ? getThreadPosts(repo.slug) : []));
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayDate);
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [mode, setMode] = useState('edit');
  const [error, setError] = useState('');

  useEffect(() => {
    setChain(repo ? getThreadPosts(repo.slug) : []);
    setTitle('');
    setDate(getTodayDate());
    setContent('');
    setAttachments([]);
    setMode('edit');
    setError('');
  }, [slug, repo]);

  if (!repo) {
    return (
      <main className="post_page">
        <article className="post_article post_not_found">
          <h1>Repository thread not found</h1>
          <p>The project thread you requested does not exist.</p>
          <Link to="/Portfolio" className="post_back_link">
            ← Back to Portfolio
          </Link>
        </article>
      </main>
    );
  }

  const handleAddPost = (event) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title for this thread post.');
      setMode('edit');
      return;
    }
    if (!content.trim()) {
      setError('Please write some Markdown content for this thread post.');
      setMode('edit');
      return;
    }

    setError('');
    addThreadPost(repo.slug, { title, content, date, attachments });
    setChain(getThreadPosts(repo.slug));
    setTitle('');
    setContent('');
    setAttachments([]);
    setDate(getTodayDate());
    setMode('edit');
  };

  const handleDelete = (postId) => {
    deleteThreadPost(repo.slug, postId);
    setChain(getThreadPosts(repo.slug));
  };

  return (
    <main className="thread_page">
      <section className="thread_header_card">
        <Link to="/Portfolio" className="post_back_link">
          ← Back to Portfolio
        </Link>

        <div className="thread_header_top">
          <div>
            <h1 className="thread_title">{repo.displayName}</h1>
            <p className="thread_repo_slug">Duc-T-Nguyen/{repo.name}</p>
          </div>
          <a
            href={repo.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="thread_github_btn"
          >
            View on GitHub ↗
          </a>
        </div>

        <p className="thread_description">{repo.description}</p>

        <div className="thread_badges">
          <span className="post_tag">{repo.language}</span>
          <span className="post_tag">{repo.category}</span>
          <span className="post_tag">Updated {repo.updatedAt}</span>
          <span className="post_tag">
            {chain.length} {chain.length === 1 ? 'post' : 'posts'} in chain
          </span>
        </div>
      </section>

      <section className="thread_chain" aria-label="Repository post chain">
        {chain.map((entry, index) => (
          <div key={entry.id} className="thread_node">
            <div className="thread_rail" aria-hidden="true">
              <span className="thread_step_badge">#{index + 1}</span>
              {index < chain.length - 1 && <span className="thread_connector" />}
            </div>

            <article className="thread_post_card">
              <header className="thread_post_header">
                <div>
                  <h2 className="thread_post_title">{entry.title}</h2>
                  <div className="post_meta">
                    {entry.date && <time dateTime={entry.date}>{entry.date}</time>}
                    {entry.date && entry.readTime && <span aria-hidden="true">·</span>}
                    {entry.readTime && <span>{entry.readTime}</span>}
                  </div>
                </div>

                <div className="thread_post_actions">
                  {entry.blogPostSlug && (
                    <Link
                      to={`/posts/${entry.blogPostSlug}`}
                      className="thread_inline_link"
                    >
                      Open full post →
                    </Link>
                  )}
                  {entry.isUserCreated && (
                    <button
                      type="button"
                      className="thread_delete_btn"
                      onClick={() => handleDelete(entry.id)}
                      aria-label={`Delete ${entry.title}`}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </header>

              <div className="post_body">
                <MarkdownRenderer
                  content={entry.content}
                  attachments={entry.attachments}
                />
              </div>

              <AttachmentList attachments={entry.attachments} />
            </article>
          </div>
        ))}
      </section>

      <section className="thread_composer_card" aria-label="Add post to thread">
        <form onSubmit={handleAddPost} noValidate>
          <div className="thread_composer_top">
            <div>
              <h2 className="thread_composer_heading">Add to Thread Chain</h2>
              <p className="thread_composer_hint">
                Append post #{chain.length + 1} to <strong>{repo.displayName}</strong>
              </p>
            </div>

            <div className="mode_toggle" role="group" aria-label="Thread editor mode">
              <button
                type="button"
                className={`mode_btn ${mode === 'edit' ? 'mode_btn_active' : ''}`}
                aria-pressed={mode === 'edit'}
                onClick={() => setMode('edit')}
              >
                Edit Markdown
              </button>
              <button
                type="button"
                className={`mode_btn ${mode === 'preview' ? 'mode_btn_active' : ''}`}
                aria-pressed={mode === 'preview'}
                onClick={() => setMode('preview')}
              >
                Preview (Read-Only)
              </button>
            </div>
          </div>

          {error && (
            <div className="add_post_error" role="alert">
              {error}
            </div>
          )}

          {mode === 'edit' ? (
            <div className="thread_composer_fields">
              <div className="thread_meta_row">
                <label className="field_group thread_title_field">
                  <span className="field_label">Post Title</span>
                  <input
                    type="text"
                    className="field_input"
                    placeholder="e.g. Milestone 2: Performance tuning..."
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (error) setError('');
                    }}
                  />
                </label>

                <label className="field_group">
                  <span className="field_label">Date</span>
                  <input
                    type="date"
                    className="field_input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
              </div>

              <label className="field_group">
                <span className="field_label">Markdown Content</span>
                <textarea
                  className="markdown_textarea thread_textarea"
                  aria-label="Thread post markdown content"
                  placeholder="Write an update, design note, or changelog entry in Markdown..."
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    if (error) setError('');
                  }}
                  rows={8}
                />
              </label>

              <AttachmentManager
                attachments={attachments}
                onChange={setAttachments}
                onInsertMarkdown={(snippet) =>
                  setContent((prev) => (prev ? `${prev}\n\n${snippet}` : snippet))
                }
              />
            </div>
          ) : (
            <div className="preview_section thread_preview">
              <div className="preview_banner">Read-only preview</div>
              <h3 className="thread_post_title">{title.trim() || 'Untitled Update'}</h3>
              <div className="post_body">
                {content.trim() ? (
                  <MarkdownRenderer
                    content={content}
                    attachments={attachments}
                  />
                ) : (
                  <p className="preview_empty">
                    Nothing to preview yet. Switch to Edit Markdown to write your update.
                  </p>
                )}
              </div>
              <AttachmentList attachments={attachments} />
            </div>
          )}

          <div className="thread_composer_footer">
            <button type="submit" className="action_btn action_primary">
              Post to Thread
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
