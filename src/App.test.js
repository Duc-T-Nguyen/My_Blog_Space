import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import {
  MAX_LOCAL_FILE_SIZE,
  getSafeAttachmentUrl,
  readFileAsAttachment,
} from './utils/attachments';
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

  // Main is read-only (no Edit/Delete buttons) and shows chronological General + Thread posts with badges
  expect(screen.queryByRole('button', { name: /Delete/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /^Edit /i })).not.toBeInTheDocument();
  expect(screen.getByText(/Welcome to My Blog Space/i)).toBeInTheDocument();
  expect(screen.getByText(/Building a Fast Blog with React and Vite/i)).toBeInTheDocument();
  expect(screen.getByText(/Repo Threads & Markdown Attachments Launch/i)).toBeInTheDocument();
  expect(screen.getByText('Thread: My Blog Space')).toBeInTheDocument();
  expect(screen.getByText('Thread: Time-Travel Proxy')).toBeInTheDocument();

  // Verify chronological order (2026-12-28 thread post appears before 2026-12-27 general post)
  const cardHeadings = screen.getAllByRole('heading', { level: 2 });
  expect(cardHeadings[0]).toHaveTextContent(/Repo Threads & Markdown Attachments Launch/i);
  expect(cardHeadings[1]).toHaveTextContent(/Welcome to My Blog Space/i);
});

test('navigates to read-only post route when clicking a post card on Main', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByText(/Welcome to My Blog Space/i));

  expect(window.location.pathname).toBe('/posts/welcome-to-my-blog-space');
  expect(screen.getByRole('heading', { name: /How Publishing Works/i })).toBeInTheDocument();
  expect(screen.getByText(/Read-Only/i)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Edit Post/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Delete/i })).not.toBeInTheDocument();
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
  expect(screen.getByRole('heading', { name: 'General Posts' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Thread Posts' })).toBeInTheDocument();
  expect(screen.getAllByRole('heading', { name: /December 2026/i }).length).toBeGreaterThanOrEqual(1);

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

  // Clear tag filter, narrow to General Posts, and test sort order
  await user.click(screen.getByRole('button', { name: /^All \(/i }));
  await user.click(screen.getByRole('button', { name: /^General Posts \(/i }));
  await user.selectOptions(screen.getByLabelText(/Sort posts/i), 'oldest');
  const headings = screen.getAllByRole('heading', { level: 2 });
  // headings[0] is "General Posts", headings[1] is oldest general post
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
  expect(screen.getByRole('heading', { name: 'WyTranslate' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Cadence' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'MLflow' })).not.toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'News Scrapper Application' })
  ).not.toBeInTheDocument();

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
  expect(screen.getByText(/3 posts in chain/i)).toBeInTheDocument();
  // Delete button is not exposed on the thread page itself (only behind Search and Edit)
  expect(screen.queryByRole('button', { name: /Delete Replay Engine Notes/i })).not.toBeInTheDocument();

  // Navigate to Search and Edit to delete the thread post
  await user.click(screen.getByRole('link', { name: 'Search and Edit' }));
  await user.click(screen.getByRole('button', { name: /Delete Replay Engine Notes/i }));
  await user.click(screen.getByRole('button', { name: /Confirm delete Replay Engine Notes/i }));
  expect(screen.queryByText('Replay Engine Notes')).not.toBeInTheDocument();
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

test('attaches local files and external links to a post and renders them on PostPage', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole('link', { name: 'Add Post' }));
  await user.type(screen.getByPlaceholderText(/Enter post title/i), 'Post With Attachments');
  await user.type(screen.getByLabelText(/Markdown content/i), 'See attached files below.');

  // Upload a local file
  const localFile = new File(['hello attachment'], 'notes.txt', { type: 'text/plain' });
  const fileInput = screen.getByLabelText(/Upload local attachment/i);
  await user.upload(fileInput, localFile);

  expect(await screen.findByText('notes.txt')).toBeInTheDocument();
  expect(screen.getByText('Local File')).toBeInTheDocument();

  // Reject unsafe URL
  const urlInput = screen.getByLabelText(/External attachment URL/i);
  await user.type(urlInput, 'javascript:alert(1)');
  await user.click(screen.getByRole('button', { name: /Add Link/i }));
  expect(screen.getByRole('alert')).toHaveTextContent(/valid http:\/\/ or https:\/\//i);

  // Add valid external link (Google Drive)
  await user.clear(urlInput);
  await user.type(urlInput, 'https://drive.google.com/file/d/abc123/view');
  await user.type(screen.getByLabelText(/External attachment label/i), 'Design Spec');
  await user.click(screen.getByRole('button', { name: /Add Link/i }));

  expect(screen.getByText('Design Spec')).toBeInTheDocument();
  expect(screen.getByText('Google Drive')).toBeInTheDocument();

  // Publish and verify attachments render on PostPage
  await user.click(screen.getByRole('button', { name: /Publish Post/i }));
  expect(window.location.pathname).toBe('/posts/post-with-attachments');
  expect(screen.getByRole('heading', { name: /Attachments \(2\)/i })).toBeInTheDocument();
  expect(screen.getByText('notes.txt')).toBeInTheDocument();
  expect(screen.getByText('Design Spec')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Open in Google Drive/i })).toHaveAttribute(
    'rel',
    'noopener noreferrer'
  );
});

test('supports local file uploads up to 5 MB and rejects larger files', async () => {
  expect(MAX_LOCAL_FILE_SIZE).toBe(5 * 1024 * 1024);

  const fourMbFile = new File([new Uint8Array(4 * 1024 * 1024)], 'deck.pdf', {
    type: 'application/pdf',
  });
  const ok = await readFileAsAttachment(fourMbFile);
  expect(ok.name).toBe('deck.pdf');
  expect(ok.kind).toBe('pdf');
  expect(ok.size).toBe(4 * 1024 * 1024);

  const oversizedFile = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.zip', {
    type: 'application/zip',
  });
  await expect(readFileAsAttachment(oversizedFile)).rejects.toThrow(
    /5 MB local attachment limit/i
  );
});

test('views files inline in markdown and expands PNG/text attachments to full view', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole('link', { name: 'Add Post' }));
  await user.type(screen.getByPlaceholderText(/Enter post title/i), 'Visual Post');
  await user.type(screen.getByLabelText(/Markdown content/i), 'Check this diagram:');

  // Upload a PNG image and a text file
  const pngFile = new File([new Uint8Array([137, 80, 78, 71])], 'diagram.png', {
    type: 'image/png',
  });
  const textFile = new File(['Full file contents line 1'], 'readme-notes.txt', {
    type: 'text/plain',
  });
  const fileInput = screen.getByLabelText(/Upload local attachment/i);
  await user.upload(fileInput, [pngFile, textFile]);

  expect(await screen.findByText('diagram.png')).toBeInTheDocument();
  expect(screen.getByText('readme-notes.txt')).toBeInTheDocument();

  // Insert both into the Markdown content
  const insertButtons = screen.getAllByRole('button', { name: /Insert in MD/i });
  await user.click(insertButtons[0]);
  await user.click(insertButtons[1]);

  await user.click(screen.getByRole('button', { name: /Publish Post/i }));
  expect(window.location.pathname).toBe('/posts/visual-post');

  // Expand the PNG from the Attachments section at the end of the post
  await user.click(screen.getByRole('button', { name: /View full file diagram\.png/i }));
  expect(
    screen.getByRole('dialog', { name: /Full view of diagram\.png/i })
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Close full view/i }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  // View the text file directly from the inline link inside the Markdown post
  await user.click(screen.getByRole('button', { name: /readme-notes\.txt \(View file/i }));
  expect(
    screen.getByRole('dialog', { name: /Full view of readme-notes\.txt/i })
  ).toBeInTheDocument();
  expect(await screen.findByText(/Full file contents line 1/i)).toBeInTheDocument();
});

test('deletes general and thread posts exclusively from Search and Edit with confirmation', async () => {
  const user = userEvent.setup();
  render(<App />);

  // Delete a general post from Search and Edit
  await user.click(screen.getByRole('link', { name: 'Search and Edit' }));
  await user.click(screen.getByRole('button', { name: /Delete Welcome to My Blog Space/i }));
  await user.click(
    screen.getByRole('button', { name: /Confirm delete Welcome to My Blog Space/i })
  );
  expect(screen.queryByText(/Welcome to My Blog Space/i)).not.toBeInTheDocument();
  expect(getPostBySlug('welcome-to-my-blog-space')).toBeUndefined();

  // Edit a thread post from Search and Edit
  await user.click(
    screen.getByRole('link', { name: /Edit Proxy Architecture & Replay Design Notes/i })
  );
  expect(window.location.pathname).toBe(
    '/edit-thread-post/time-travel-proxy/seed-time-travel-proxy-1'
  );
  const titleInput = screen.getByPlaceholderText(/Enter post title/i);
  await user.clear(titleInput);
  await user.type(titleInput, 'Updated Proxy Replay Notes');
  await user.click(screen.getByRole('button', { name: /Save Changes/i }));
  expect(window.location.pathname).toBe('/portfolio/time-travel-proxy');
  expect(screen.getByRole('heading', { name: 'Updated Proxy Replay Notes' })).toBeInTheDocument();
});

test('blocks prototype pollution in frontmatter and unsafe attachment URLs', () => {
  const parsed = parseFrontmatter(
    '---\ntitle: Safe\n__proto__: polluted\nconstructor: bad\n---\nBody'
  );
  expect(parsed.data.title).toBe('Safe');
  expect(({}).polluted).toBeUndefined();
  expect(Object.prototype.hasOwnProperty.call(parsed.data, '__proto__')).toBe(false);
  expect(Object.prototype.hasOwnProperty.call(parsed.data, 'constructor')).toBe(false);

  expect(
    getSafeAttachmentUrl({ isLocal: false, url: 'javascript:alert(1)' })
  ).toBe('');
  expect(
    getSafeAttachmentUrl({ isLocal: true, url: 'data:text/html,<script>alert(1)</script>' })
  ).toBe('');
  expect(
    getSafeAttachmentUrl(
      { isLocal: true, url: 'data:image/svg+xml,<svg onload=alert(1)>' },
      '',
      'image'
    )
  ).toBe('');
  expect(
    getSafeAttachmentUrl(
      { isLocal: true, url: 'data:image/png;base64,iVBORw0KGgo=' },
      '',
      'image'
    )
  ).toBe('data:image/png;base64,iVBORw0KGgo=');
  expect(
    getSafeAttachmentUrl({ isLocal: false, url: 'https://github.com/Duc-T-Nguyen' })
  ).toBe('https://github.com/Duc-T-Nguyen');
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
