import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { getAllPosts, getPostBySlug, parseFrontmatter } from './utils/posts';

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  window.history.pushState({}, '', '/');
});

test('renders navigation bar with Search and Edit, Add Post, Portfolio, and About', () => {
  render(<App />);
  expect(screen.getByRole('link', { name: 'Main' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Search and Edit' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Add Post' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Portfolio' })).toBeInTheDocument();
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

test('filters Search and Edit page by search, tag, and archive sort order', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole('link', { name: 'Search and Edit' }));
  expect(screen.getByRole('heading', { name: /Search and Edit/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /December 2026/i })).toBeInTheDocument();

  // Search filter
  const searchInput = screen.getByRole('searchbox', { name: /Search posts/i });
  await user.type(searchInput, 'security');
  expect(
    screen.getByText(/Frontend Security Checklist for Personal Blogs/i)
  ).toBeInTheDocument();
  expect(screen.queryByText(/Welcome to My Blog Space/i)).not.toBeInTheDocument();

  // Empty state + clear filters
  await user.clear(searchInput);
  await user.type(searchInput, 'no-such-keyword-xyz');
  expect(screen.getByRole('heading', { name: /No matching posts/i })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Clear filters/i }));
  expect(screen.getByText(/Welcome to My Blog Space/i)).toBeInTheDocument();

  // Tag filter
  await user.click(screen.getByRole('button', { name: /#vite/i }));
  expect(screen.getByText(/Building a Fast Blog with React and Vite/i)).toBeInTheDocument();
  expect(screen.queryByText(/Welcome to My Blog Space/i)).not.toBeInTheDocument();

  // Clear tag filter and test sort order
  await user.click(screen.getByRole('button', { name: /^All \(/i }));
  await user.selectOptions(screen.getByLabelText(/Sort posts/i), 'oldest');
  const headings = screen.getAllByRole('heading', { level: 2 });
  expect(headings[1]).toHaveTextContent(/Frontend Security Checklist/i);
});

test('clicking a tag on PostPage navigates to filtered Search and Edit page', async () => {
  const user = userEvent.setup();
  window.history.pushState({}, '', '/posts/building-with-react-and-vite');
  render(<App />);

  await user.click(screen.getByRole('link', { name: '#vite' }));
  expect(window.location.pathname).toBe('/ContentPage');
  expect(window.location.search).toBe('?tag=vite');
  expect(screen.getByText(/Building a Fast Blog with React and Vite/i)).toBeInTheDocument();
  expect(screen.queryByText(/Welcome to My Blog Space/i)).not.toBeInTheDocument();
});

test('edits an existing post from the Search and Edit page edit button', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole('link', { name: 'Search and Edit' }));
  await user.click(screen.getByRole('link', { name: /Edit Welcome to My Blog Space/i }));

  expect(window.location.pathname).toBe('/edit-post/welcome-to-my-blog-space');
  expect(screen.getByRole('heading', { name: /Edit Post/i })).toBeInTheDocument();

  const titleInput = screen.getByPlaceholderText(/Enter post title/i);
  expect(titleInput).toHaveValue('Welcome to My Blog Space');

  await user.clear(titleInput);
  await user.type(titleInput, 'Welcome to My Updated Blog Space');

  const contentInput = screen.getByLabelText(/Markdown content/i);
  await user.clear(contentInput);
  await user.type(contentInput, '## Updated Section\n\nEdited content works!');

  await user.click(screen.getByRole('button', { name: /Save Changes/i }));

  expect(window.location.pathname).toBe('/posts/welcome-to-my-blog-space');
  expect(
    screen.getByRole('heading', { name: /Welcome to My Updated Blog Space/i })
  ).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Updated Section/i })).toBeInTheDocument();
});

test('renders Portfolio with all repos, filters repos, and opens repo threads with post chains', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole('link', { name: 'Portfolio' }));
  expect(window.location.pathname).toBe('/Portfolio');
  expect(screen.getByRole('heading', { name: 'Portfolio' })).toBeInTheDocument();
  expect(screen.getByText(/Showing 26 of 26 repositories/i)).toBeInTheDocument();

  // Search for a specific repo
  const repoSearch = screen.getByRole('searchbox', { name: /Search repositories/i });
  await user.type(repoSearch, 'time-travel-proxy');
  expect(screen.getByRole('heading', { name: 'Time-Travel Proxy' })).toBeInTheDocument();
  expect(screen.getByText(/Showing 1 of 26 repositories/i)).toBeInTheDocument();

  // Open its dedicated thread
  await user.click(screen.getByRole('link', { name: /Open thread for Time-Travel Proxy/i }));
  expect(window.location.pathname).toBe('/portfolio/time-travel-proxy');
  expect(screen.getByRole('heading', { name: 'Time-Travel Proxy' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Thread Start: Time-Travel Proxy/i })).toBeInTheDocument();

  // Append a new post to the repo's post chain
  await user.type(
    screen.getByPlaceholderText(/Milestone 2: Performance tuning/i),
    'Replay Engine Notes'
  );
  await user.type(
    screen.getByLabelText(/Thread post markdown content/i),
    'Added **snapshot replay** support.'
  );
  await user.click(screen.getByRole('button', { name: /Post to Thread/i }));

  expect(screen.getByRole('heading', { name: 'Replay Engine Notes' })).toBeInTheDocument();
  expect(screen.getByText(/2 posts in chain/i)).toBeInTheDocument();

  // Delete the user-added thread post
  await user.click(screen.getByRole('button', { name: /Delete Replay Engine Notes/i }));
  expect(screen.queryByRole('heading', { name: 'Replay Engine Notes' })).not.toBeInTheDocument();
  expect(screen.getByText(/1 post in chain/i)).toBeInTheDocument();
});

test('renders About page with real sections and no lorem ipsum', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole('link', { name: 'About' }));
  expect(window.location.pathname).toBe('/About');
  expect(screen.getByRole('heading', { name: 'About Us' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /What is this Project About/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Writing Focus & Resources/i })).toBeInTheDocument();
  expect(screen.queryByText(/Lorem ipsum/i)).not.toBeInTheDocument();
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
