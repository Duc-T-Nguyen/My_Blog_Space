import Cardmodule from '../components/Cardmodule.js';
import { getAllPosts } from '../utils/posts.js';

function ContentPage() {
  const posts = getAllPosts();

  return (
    <div className="container">
      <h1 style={{ fontFamily: 'Georgia, serif', textAlign: 'center', paddingTop: '24px' }}>
        Content Page
      </h1>
      <div className="card_container">
        {posts.map((post) => (
          <Cardmodule
            key={post.slug}
            to={`/posts/${post.slug}`}
            title={post.title}
            description={post.summary}
            date={post.date}
            readTime={post.readTime}
            tags={post.tags}
          />
        ))}
      </div>
    </div>
  );
}

export default ContentPage;
