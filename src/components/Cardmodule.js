import { Link } from 'react-router-dom';
import './Cardmodule.css';

const Cardmodule = ({ title, description, to, editTo, date, readTime, tags = [] }) => {
    const body = (
        <>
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

    if (to && editTo) {
        return (
            <article className="card card_interactive">
                <div className="card_inner">
                    <Link to={to} className="card_main_link">
                        {body}
                    </Link>
                    <div className="card_footer">
                        <Link to={to} className="card_read_more">
                            Read post →
                        </Link>
                        <Link
                            to={editTo}
                            className="card_edit_btn"
                            aria-label={`Edit ${title}`}
                        >
                            Edit
                        </Link>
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
                    <span className='card_read_more'>Read post →</span>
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
