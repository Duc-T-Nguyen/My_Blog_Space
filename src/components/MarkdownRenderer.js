import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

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

export default function MarkdownRenderer({ content }) {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{ a: SafeLink }}
        >
            {content}
        </ReactMarkdown>
    );
}
