import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { getAllPosts, getPostBySlug, parseFrontmatter } from './utils/posts';

beforeEach(() => {
  window.history.pushState({}, '', '/');
});

test('renders navigation bar and markdown post cards on homepage', () => {
  render(<App />);
  expect(screen.getByRole('link', { name: 'Main' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'About' })).toBeInTheDocument();
  expect(screen.getByText(/Welcome to My Blog Space/i)).toBeInTheDocument();
  expect(screen.getByText(/Building a Fast Blog with React and Vite/i)).toBeInTheDocument();
});

test('navigates to dynamic post route when clicking a post card', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByText(/Welcome to My Blog Space/i));

  expect(window.location.pathname).toBe('/posts/welcome-to-my-blog-space');
  expect(screen.getByRole('heading', { name: /How Publishing Works/i })).toBeInTheDocument();
  expect(screen.getByText(/Back to all posts/i)).toBeInTheDocument();
});

test('renders not found message for unknown post slug', () => {
  window.history.pushState({}, '', '/posts/non-existent-post');
  render(<App />);

  expect(screen.getByRole('heading', { name: /Post not found/i })).toBeInTheDocument();
});

test('loads posts sorted newest first and parses frontmatter', () => {
  const posts = getAllPosts();
  expect(posts.length).toBeGreaterThanOrEqual(3);
  expect(posts[0].slug).toBe('welcome-to-my-blog-space');
  expect(getPostBySlug('building-with-react-and-vite')?.title).toBe(
    'Building a Fast Blog with React and Vite'
  );

  const parsed = parseFrontmatter(
    '---\ntitle: "Test Post"\ntags: [one, two]\n---\n\nHello **world**!'
  );
  expect(parsed.data).toEqual({ title: 'Test Post', tags: ['one', 'two'] });
  expect(parsed.content).toBe('Hello **world**!');
});
