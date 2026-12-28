---
title: Welcome to My Blog Space
date: 2026-12-27
summary: A quick introduction to this blog space and how new articles are authored as Markdown files with automatic routing.
tags: [intro, markdown, blogging]
---

Welcome to **My Blog Space**! This site is powered by React, React Router, and Vite, with posts written directly in Markdown.

## How Publishing Works

Adding a new post takes just one step:

1. Create a new `.md` file inside `src/posts/`.
2. Add frontmatter at the top (`title`, `date`, `summary`, and `tags`).
3. Write your content using standard or GitHub-flavored Markdown.

Vite automatically bundles every `.md` file in `src/posts/`, generates a clean URL at `/posts/<slug>`, and displays the post on the home and content pages.

## Example Frontmatter

```yaml
---
title: My Next Post
date: 2026-12-28
summary: A short description that appears on post cards.
tags: [notes, web]
---
```

Happy writing!
