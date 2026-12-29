import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Cardmodule.css';

const Cardmodule = ({
    title,
    description,
    to,
    editTo,
    onDelete,
    date,
    readTime,
    tags = [],
    badge,
    badgeVariant = 'general',
    actionLabel = 'Read post →',
}) => {
    const [confirmingDelete, setConfirmingDelete] = useState(false);

    const body = (
        <>
            {badge && (
                <div className="card_badge_row">
                    <span
                        className={`card_origin_badge ${
                            badgeVariant === 'thread'
                                ? 'card_origin_badge_thread'
                                : 'card_origin_badge_general'
                        }`}
                    >
                        {badge}
                    </span>
                </div>
            )}

            <h2 className='titlebox'>{title}</h2>

            {(date || readTime) && (
                <div className='card_meta'>
                    {date && <span>{date}</span>}
                    {date && readTime && <span aria-hidden="true">·</span>}
                    {readTime && <span>{readTime}</span>}
                </div>
            )}

            <p className='textbox'>{description}</p>

            {tags.length > 0 && (
                <div className='card_tags'>
                    {tags.map((tag) => (
                        <span key={tag} className='card_tag'>
                            #{tag}
                        </span>
                    ))}
                </div>
            )}
        </>
    );

    if (to && (editTo || onDelete)) {
        return (
            <article className="card card_interactive">
                <div className="card_inner">
                    <Link to={to} className="card_main_link">
                        {body}
                    </Link>
                    <div className="card_footer">
                        <Link to={to} className="card_read_more">
                            {actionLabel}
                        </Link>
                        <div className="card_footer_actions">
                            {editTo && (
                                <Link
                                    to={editTo}
                                    className="card_edit_btn"
                                    aria-label={`Edit ${title}`}
                                >
                                    Edit
                                </Link>
                            )}
                            {onDelete &&
                                (confirmingDelete ? (
                                    <div className="card_delete_confirm">
                                        <button
                                            type="button"
                                            className="card_delete_btn card_delete_btn_confirm"
                                            aria-label={`Confirm delete ${title}`}
                                            onClick={() => {
                                                setConfirmingDelete(false);
                                                onDelete();
                                            }}
                                        >
                                            Confirm
                                        </button>
                                        <button
                                            type="button"
                                            className="card_cancel_btn"
                                            onClick={() => setConfirmingDelete(false)}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        className="card_delete_btn"
                                        aria-label={`Delete ${title}`}
                                        onClick={() => setConfirmingDelete(true)}
                                    >
                                        Delete
                                    </button>
                                ))}
                        </div>
                    </div>
                </div>
            </article>
        );
    }

    if (to) {
        return (
            <Link to={to} className="card card_link">
                <div className="card_inner">
                    {body}
                    <span className='card_read_more'>{actionLabel}</span>
                </div>
            </Link>
        );
    }

    return (
        <div className="card">
            <div className="card_inner">{body}</div>
        </div>
    );
};

export default Cardmodule;
