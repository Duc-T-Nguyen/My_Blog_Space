# My Blog Space

A personal blog built with **React**, **React Router**, and **Vite**, featuring Markdown-driven posts, an in-app Markdown editor with read-only preview, a searchable/taggable archive, and a light/dark theme toggle.

## Features

- **Markdown-Driven Posts & Dynamic Routes:** `.md` files in `src/posts/` are automatically discovered at build time and served at `/posts/:slug` using `react-markdown` + `remark-gfm` (no `dangerouslySetInnerHTML`).
- **Add & Edit Posts (`/add-post`, `/edit-post/:slug`):** Write new posts or edit existing ones in Markdown with a formatting toolbar, attach local files (images, PDFs, docs) or external links (GitHub, Google Drive, Figma, YouTube, Notion, etc.) with one-click Markdown insertion, switch between **Edit Markdown** and **Preview (Read-Only)** modes, save directly in the browser (`localStorage`), or download a frontmatter-formatted `.md` file to commit into `src/posts/`.
- **Search and Edit (`/ContentPage`):** Search across titles, summaries, tags, and article bodies; filter by tag (including clickable tag links from articles) and year; sort newest/oldest first; browse posts grouped by month and year; and jump directly into editing any post.
- **Portfolio & Repo Threads (`/Portfolio`, `/portfolio/:slug`):** Showcases all 26 GitHub repositories with search and category filters; each repository opens its own dedicated thread with a connected Markdown post chain where you can append new devlog updates.
- **About (`/About`):** Structured overview of the blog, bio, writing focus, and links.
- **Light & Dark Theme:** Toggle between the default theme and a darker variant of the same palette via the navbar switch, persisted in `localStorage`.

## Tech Stack

- [React 19](https://react.dev/) & [React Router 7](https://reactrouter.com/)
- [Vite 6](https://vite.dev/)
- [react-markdown](https://github.com/remarkjs/react-markdown) & [remark-gfm](https://github.com/remarkjs/remark-gfm)
- [Vitest](https://vitest.dev/) & [React Testing Library](https://testing-library.com/)

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Available Scripts

| Command | Description |
| ------- | ----------- |
| `npm run dev` (or `npm start`) | Start the Vite development server |
| `npm test` | Run the Vitest test suite (`vitest run`) |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

## Publishing a New Post

You can publish posts in two ways:

1. **In the app:** Open **Add Post** (`/add-post`), write in Markdown, check the read-only preview, and click **Publish Post** (saved locally in your browser) or **Download `.md`** to save the file into `src/posts/`.
2. **Directly in Git:** Add a `.md` file inside `src/posts/` with YAML frontmatter:

```markdown
---
title: My New Post
date: 2026-12-28
summary: Short summary displayed on post cards.
tags: [react, notes]
---

Write your post content in Markdown here.
```

## Project Structure

```text
src/
├── components/
│   ├── Cardmodule.js          # Reusable post/info card
│   ├── MarkdownRenderer.js    # Safe React Markdown + GFM renderer
│   ├── navigation_bar/        # Top navigation bar
│   └── toggle_bar/            # Light/dark theme switch
├── context/
│   └── ThemeContext.js        # Global theme state & persistence
├── pages/
│   ├── About.js               # About page
│   ├── AddPost.js             # Markdown editor with Edit/Preview toggle
│   ├── ContentPage.js         # Searchable, taggable, grouped archive
│   └── PostPage.js            # Dynamic /posts/:slug reader view
├── posts/                     # Static Markdown blog posts (*.md)
└── utils/
    └── posts.js               # Frontmatter parser, loader, & post storage
```

## Security

See [SECURITY.md](./SECURITY.md) for supported versions, vulnerability reporting via GitHub Security Advisories, and frontend security practices.
