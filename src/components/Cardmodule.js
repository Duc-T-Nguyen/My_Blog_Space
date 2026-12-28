import { Link } from 'react-router-dom';
import './Cardmodule.css';

const Cardmodule = ({ title, description, to, date, readTime, tags = [] }) => {
    const content = (
        <div className="card_inner">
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

            {to && <span className='card_read_more'>Read post →</span>}
        </div>
    );

    if (to) {
        return (
            <Link to={to} className="card card_link">
                {content}
            </Link>
        );
    }

    return <div className="card">{content}</div>;
};

export default Cardmodule;
