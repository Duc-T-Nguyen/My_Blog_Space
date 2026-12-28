import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { getAllPosts, getPostBySlug, parseFrontmatter } from './utils/posts';

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  window.history.pushState({}, '', '/');
});

test('renders navigation bar with Add Post and markdown post cards on homepage', () => {
  render(<App />);
  expect(screen.getByRole('link', { name: 'Main' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Add Post' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Portfolio' })).not.toBeInTheDocument();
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

test('navigates to Add Post, toggles between edit and read-only preview, and publishes', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole('link', { name: 'Add Post' }));
  expect(window.location.pathname).toBe('/add-post');

  await user.type(screen.getByPlaceholderText(/Enter post title/i), 'My Custom Note');
  await user.type(screen.getByPlaceholderText(/react, notes, markdown/i), 'journal, md');
  await user.type(
    screen.getByLabelText(/Markdown content/i),
    '## Section One\n\nThis is **bold** markdown.'
  );

  // Switch to read-only preview
  await user.click(screen.getByRole('button', { name: /Preview \(Read-Only\)/i }));
  expect(screen.queryByLabelText(/Markdown content/i)).not.toBeInTheDocument();
  expect(screen.getByText(/Read-only preview/i)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Section One/i })).toBeInTheDocument();

  // Switch back to edit and verify content is preserved
  await user.click(screen.getByRole('button', { name: /Edit Markdown/i }));
  expect(screen.getByLabelText(/Markdown content/i)).toHaveValue(
    '## Section One\n\nThis is **bold** markdown.'
  );

  // Publish the post
  await user.click(screen.getByRole('button', { name: /Publish Post/i }));
  expect(window.location.pathname).toBe('/posts/my-custom-note');
  expect(screen.getByRole('heading', { name: /My Custom Note/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Section One/i })).toBeInTheDocument();
});

test('renders not found message for unknown post slug', () => {
  window.history.pushState({}, '', '/posts/non-existent-post');
  render(<App />);

  expect(screen.getByRole('heading', { name: /Post not found/i })).toBeInTheDocument();
});

test('toggles between light and dark theme and persists preference', async () => {
  const user = userEvent.setup();
  render(<App />);

  expect(document.documentElement.getAttribute('data-theme')).toBe('light');

  const toggleBtn = screen.getByRole('button', { name: /Switch to dark theme/i });
  await user.click(toggleBtn);

  expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  expect(window.localStorage.getItem('my_blog_space_theme')).toBe('dark');

  const lightBtn = screen.getByRole('button', { name: /Switch to light theme/i });
  await user.click(lightBtn);

  expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  expect(window.localStorage.getItem('my_blog_space_theme')).toBe('light');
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
