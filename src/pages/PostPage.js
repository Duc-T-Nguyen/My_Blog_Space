import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getPostBySlug } from '../utils/posts.js';
import './PostPage.css';

function SafeLink({ href = '', children, ...props }) {
    const isExternal = /^https?:\/\//i.test(href);
    if (isExternal) {
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                {children}
            </a>
        );
    }
    return (
        <a href={href} {...props}>
            {children}
        </a>
    );
}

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
                <Link to="/" className="post_back_link">
                    ← Back to all posts
                </Link>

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
                                <span key={tag} className="post_tag">
                                    #{tag}
                                </span>
                            ))}
                        </div>
                    )}
                </header>

                <div className="post_body">
                    <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{ a: SafeLink }}
                    >
                        {post.content}
                    </ReactMarkdown>
                </div>
            </article>
        </main>
    );
}
