import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Cardmodule from './components/Cardmodule.js';
import About from './pages/About.js';
import Portfolio from './pages/Portfolio.js';
import NavigationBar from './components/navigation_bar/NavigationBar.js';
import ContentPage from './pages/ContentPage.js';
import PostPage from './pages/PostPage.js';
import { getAllPosts } from './utils/posts.js';

function Homepagecomp({ posts }) {
    return (
        <div className='card_container'>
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
    );
}

function NotFound() {
    return (
        <main className="post_page">
            <div className="post_article post_not_found">
                <h1>Page not found</h1>
                <p>The page you requested does not exist.</p>
                <Link to="/" className="post_back_link">
                    ← Return home
                </Link>
            </div>
        </main>
    );
}

function App() {
    const posts = getAllPosts();

    return (
        <div className="container">
            <Router>
                <NavigationBar />
                <Routes>
                    <Route path='/' element={<Homepagecomp posts={posts} />} />
                    <Route path='/posts/:slug' element={<PostPage />} />
                    <Route path='/ContentPage' element={<ContentPage />} />
                    <Route path='/About' element={<About />} />
                    <Route path='/Portfolio' element={<Portfolio />} />
                    <Route path='*' element={<NotFound />} />
                </Routes>
            </Router>
        </div>
    );
}

export default App;
