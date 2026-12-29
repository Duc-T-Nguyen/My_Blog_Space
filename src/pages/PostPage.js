import { Link, useParams } from 'react-router-dom';
import AttachmentList from '../components/AttachmentList.js';
import MarkdownRenderer from '../components/MarkdownRenderer.js';
import { getPostBySlug } from '../utils/posts.js';
import './PostPage.css';

export default function PostPage() {
    const { slug } = useParams();
    const post = getPostBySlug(slug);

    if (!post) {
        return (
            <main className="post_page">
                <article className="post_article post_not_found">
                    <h1>Post not found</h1>
                    <p>The article you are looking for does not exist or may have been moved.</p>
                    <Link to="/" className="post_back_link">
                        ← Back to all posts
                    </Link>
                </article>
            </main>
        );
    }

    return (
        <main className="post_page">
            <article className="post_article">
                <div className="post_topbar">
                    <Link to="/" className="post_back_link">
                        ← Back to all posts
                    </Link>
                    <span className="post_readonly_badge">Read-Only</span>
                </div>

                <header className="post_header">
                    <h1 className="post_title">{post.title}</h1>
                    <div className="post_meta">
                        {post.date && <time dateTime={post.date}>{post.date}</time>}
                        {post.date && post.readTime && <span aria-hidden="true">·</span>}
                        {post.readTime && <span>{post.readTime}</span>}
                    </div>
                    {post.tags.length > 0 && (
                        <div className="post_tags">
                            {post.tags.map((tag) => (
                                <Link
                                    key={tag}
                                    to={`/ContentPage?tag=${encodeURIComponent(tag)}`}
                                    className="post_tag post_tag_link"
                                >
                                    #{tag}
                                </Link>
                            ))}
                        </div>
                    )}
                </header>

                <div className="post_body">
                    <MarkdownRenderer
                        content={post.content}
                        attachments={post.attachments}
                    />
                </div>

                <AttachmentList attachments={post.attachments} />
            </article>
        </main>
    );
}
