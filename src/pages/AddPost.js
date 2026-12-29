import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AttachmentList from '../components/AttachmentList.js';
import AttachmentManager from '../components/AttachmentManager.js';
import MarkdownRenderer from '../components/MarkdownRenderer.js';
import {
    buildMarkdownDocument,
    estimateReadTime,
    getPostBySlug,
    saveUserPost,
    slugify,
    updatePost,
} from '../utils/posts.js';
import { getRepoBySlug } from '../data/repos.js';
import { getThreadPostById, updateThreadPost } from '../utils/threads.js';
import './PostPage.css';
import './AddPost.css';

const TOOLBAR_ITEMS = [
    { label: 'H2', prefix: '## ', suffix: '', placeholder: 'Heading' },
    { label: 'Bold', prefix: '**', suffix: '**', placeholder: 'bold text' },
    { label: 'Italic', prefix: '*', suffix: '*', placeholder: 'italic text' },
    { label: 'Code', prefix: '`', suffix: '`', placeholder: 'code' },
    { label: 'Quote', prefix: '> ', suffix: '', placeholder: 'Quote' },
    { label: 'List', prefix: '- ', suffix: '', placeholder: 'List item' },
    { label: 'Link', prefix: '[', suffix: '](https://example.com)', placeholder: 'link text' },
];

function getTodayDate() {
    return new Date().toISOString().slice(0, 10);
}

export default function AddPost() {
    const navigate = useNavigate();
    const { slug: editSlug, repoSlug: editRepoSlug, postId: editThreadPostId } = useParams();
    const isEditingThreadPost = Boolean(editRepoSlug && editThreadPostId);
    const isEditing = Boolean(editSlug || isEditingThreadPost);
    const editRepo = isEditingThreadPost ? getRepoBySlug(editRepoSlug) : null;
    const existingPost = isEditingThreadPost
        ? getThreadPostById(editRepoSlug, editThreadPostId)
        : editSlug
          ? getPostBySlug(editSlug)
          : null;
    const textareaRef = useRef(null);

    const [title, setTitle] = useState(() => existingPost?.title || '');
    const [date, setDate] = useState(() => existingPost?.date || getTodayDate());
    const [summary, setSummary] = useState(() => existingPost?.summary || '');
    const [tagsInput, setTagsInput] = useState(() =>
        existingPost?.tags ? existingPost.tags.join(', ') : ''
    );
    const [content, setContent] = useState(() => existingPost?.content || '');
    const [attachments, setAttachments] = useState(
        () => existingPost?.attachments || []
    );
    const [mode, setMode] = useState('edit');
    const [error, setError] = useState('');

    useEffect(() => {
        const postToEdit =
            editRepoSlug && editThreadPostId
                ? getThreadPostById(editRepoSlug, editThreadPostId)
                : editSlug
                  ? getPostBySlug(editSlug)
                  : null;
        if (postToEdit) {
            setTitle(postToEdit.title || '');
            setDate(postToEdit.date || getTodayDate());
            setSummary(postToEdit.summary || '');
            setTagsInput((postToEdit.tags || []).join(', '));
            setContent(postToEdit.content || '');
            setAttachments(postToEdit.attachments || []);
        } else if (!editSlug && !editThreadPostId) {
            setTitle('');
            setDate(getTodayDate());
            setSummary('');
            setTagsInput('');
            setContent('');
            setAttachments([]);
        }
        setMode('edit');
        setError('');
    }, [editSlug, editRepoSlug, editThreadPostId]);

    if (isEditing && !existingPost) {
        return (
            <main className="post_page">
                <article className="post_article post_not_found">
                    <h1>Post not found</h1>
                    <p>The post you are trying to edit does not exist.</p>
                    <Link to="/ContentPage" className="post_back_link">
                        ← Back to Search and Edit
                    </Link>
                </article>
            </main>
        );
    }

    const parsedTags = tagsInput
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);

    const previewSlug = isEditingThreadPost
        ? editRepoSlug
        : isEditing
          ? editSlug
          : slugify(title) || 'your-post-slug';

    const insertSnippet = ({ prefix, suffix, placeholder }) => {
        const el = textareaRef.current;
        if (!el) {
            setContent((prev) => `${prev}${prefix}${placeholder}${suffix}`);
            return;
        }
        const start = el.selectionStart ?? content.length;
        const end = el.selectionEnd ?? content.length;
        const selected = content.slice(start, end) || placeholder;
        const nextValue =
            content.slice(0, start) + prefix + selected + suffix + content.slice(end);
        setContent(nextValue);

        requestAnimationFrame(() => {
            el.focus();
            const cursorStart = start + prefix.length;
            const cursorEnd = cursorStart + selected.length;
            el.setSelectionRange(cursorStart, cursorEnd);
        });
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!title.trim()) {
            setError('Please enter a title for your post.');
            setMode('edit');
            return;
        }
        if (!content.trim()) {
            setError('Please write some Markdown content before saving.');
            setMode('edit');
            return;
        }

        setError('');
        if (isEditingThreadPost) {
            updateThreadPost(editRepoSlug, editThreadPostId, {
                title,
                date,
                summary,
                tags: parsedTags,
                content,
                attachments,
            });
            navigate(`/portfolio/${editRepoSlug}`);
            return;
        }

        const saved = isEditing
            ? updatePost(editSlug, {
                  title,
                  date,
                  summary,
                  tags: parsedTags,
                  content,
                  attachments,
              })
            : saveUserPost({
                  title,
                  date,
                  summary,
                  tags: parsedTags,
                  content,
                  attachments,
              });
        navigate(`/posts/${saved.slug}`);
    };

    const handleDownloadMarkdown = () => {
        const markdownDoc = buildMarkdownDocument({
            title: title || 'Untitled Post',
            date,
            summary,
            tags: parsedTags,
            content,
            attachments,
        });
        const blob = new Blob([markdownDoc], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${previewSlug}.md`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <main className="add_post_page">
            <form className="add_post_card" onSubmit={handleSubmit} noValidate>
                <div className="add_post_topbar">
                    <div>
                        <h1 className="add_post_heading">
                            {isEditingThreadPost
                                ? `Edit Thread Post${editRepo ? `: ${editRepo.displayName}` : ''}`
                                : isEditing
                                  ? 'Edit Post'
                                  : 'Add Post'}
                        </h1>
                        <p className="add_post_slug_hint">
                            Route:{' '}
                            <code>
                                {isEditingThreadPost
                                    ? `/portfolio/${editRepoSlug}`
                                    : `/posts/${previewSlug}`}
                            </code>
                        </p>
                    </div>

                    <div className="mode_toggle" role="group" aria-label="Editor mode">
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
                    <div className="editor_section">
                        <div className="meta_grid">
                            <label className="field_group field_full">
                                <span className="field_label">Title</span>
                                <input
                                    type="text"
                                    className="field_input"
                                    placeholder="Enter post title..."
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

                            <label className="field_group">
                                <span className="field_label">Tags (comma-separated)</span>
                                <input
                                    type="text"
                                    className="field_input"
                                    placeholder="react, notes, markdown"
                                    value={tagsInput}
                                    onChange={(e) => setTagsInput(e.target.value)}
                                />
                            </label>

                            <label className="field_group field_full">
                                <span className="field_label">Summary (optional)</span>
                                <input
                                    type="text"
                                    className="field_input"
                                    placeholder="Short description shown on post cards..."
                                    value={summary}
                                    onChange={(e) => setSummary(e.target.value)}
                                />
                            </label>
                        </div>

                        <div className="markdown_toolbar" role="toolbar" aria-label="Markdown formatting">
                            {TOOLBAR_ITEMS.map((item) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    className="toolbar_btn"
                                    onClick={() => insertSnippet(item)}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <label className="field_group field_full">
                            <span className="field_label">Markdown Content</span>
                            <textarea
                                ref={textareaRef}
                                className="markdown_textarea"
                                aria-label="Markdown content"
                                placeholder="Write your post in Markdown...&#10;&#10;## Heading&#10;&#10;Share your thoughts with **bold**, *italic*, `code`, or lists."
                                value={content}
                                onChange={(e) => {
                                    setContent(e.target.value);
                                    if (error) setError('');
                                }}
                                rows={16}
                            />
                        </label>

                        <AttachmentManager
                            attachments={attachments}
                            onChange={setAttachments}
                            onInsertMarkdown={(snippet) =>
                                insertSnippet({ prefix: `\n${snippet}\n`, suffix: '', placeholder: '' })
                            }
                        />
                    </div>
                ) : (
                    <section
                        className="preview_section"
                        aria-label="Read-only Markdown preview"
                    >
                        <div className="preview_banner">Read-only preview</div>
                        <header className="post_header">
                            <h2 className="post_title">{title.trim() || 'Untitled Post'}</h2>
                            <div className="post_meta">
                                {date && <time dateTime={date}>{date}</time>}
                                {date && <span aria-hidden="true">·</span>}
                                <span>{estimateReadTime(content)}</span>
                            </div>
                            {parsedTags.length > 0 && (
                                <div className="post_tags">
                                    {parsedTags.map((tag) => (
                                        <span key={tag} className="post_tag">
                                            #{tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </header>

                        <div className="post_body">
                            {content.trim() ? (
                                <MarkdownRenderer
                                    content={content}
                                    attachments={attachments}
                                />
                            ) : (
                                <p className="preview_empty">
                                    Nothing to preview yet. Switch to Edit Markdown to start writing.
                                </p>
                            )}
                        </div>

                        <AttachmentList attachments={attachments} />
                    </section>
                )}

                <div className="add_post_actions">
                    {isEditing && (
                        <Link to="/ContentPage" className="action_btn action_secondary action_link">
                            Cancel
                        </Link>
                    )}
                    <button
                        type="button"
                        className="action_btn action_secondary"
                        onClick={handleDownloadMarkdown}
                    >
                        Download .md
                    </button>
                    <button type="submit" className="action_btn action_primary">
                        {isEditing ? 'Save Changes' : 'Publish Post'}
                    </button>
                </div>
            </form>
        </main>
    );
}
