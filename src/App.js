import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Cardmodule from './components/Cardmodule.js';
import About from './pages/About.js';
import AddPost from './pages/AddPost.js';
import Portfolio from './pages/Portfolio.js';
import RepoThread from './pages/RepoThread.js';
import NavigationBar from './components/navigation_bar/NavigationBar.js';
import ContentPage from './pages/ContentPage.js';
import PostPage from './pages/PostPage.js';
import { ThemeProvider } from './context/ThemeContext.js';
import { getAllPosts } from './utils/posts.js';

function Homepagecomp() {
    const posts = getAllPosts();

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
    return (
        <ThemeProvider>
            <div className="container">
                <Router>
                    <NavigationBar />
                    <Routes>
                        <Route path='/' element={<Homepagecomp />} />
                        <Route path='/posts/:slug' element={<PostPage />} />
                        <Route path='/ContentPage' element={<ContentPage />} />
                        <Route path='/About' element={<About />} />
                        <Route path='/Portfolio' element={<Portfolio />} />
                        <Route path='/portfolio/:slug' element={<RepoThread />} />
                        <Route path='/add-post' element={<AddPost />} />
                        <Route path='/edit-post/:slug' element={<AddPost />} />
                        <Route path='*' element={<NotFound />} />
                    </Routes>
                </Router>
            </div>
        </ThemeProvider>
    );
}

export default App;
