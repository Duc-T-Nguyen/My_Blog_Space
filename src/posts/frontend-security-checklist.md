---
title: Frontend Security Checklist for Personal Blogs
date: 2026-12-15
summary: Simple habits that keep a static React blog secure, from safe Markdown rendering to dependency hygiene.
tags: [security, react, best-practices]
---

Even a static personal blog benefits from good security hygiene. Here are the core practices followed in this repository:

## 1. Render Markdown Safely

Avoid injecting raw HTML strings with `dangerouslySetInnerHTML`. Instead, render Markdown into React elements using `react-markdown`, which escapes raw HTML by default and prevents cross-site scripting (XSS).

## 2. Protect External Links

When opening external links in a new tab (`target="_blank"`), always include `rel="noopener noreferrer"` so the opened page cannot access `window.opener`.

## 3. Keep Dependencies Audited

Run `npm audit` regularly to catch known vulnerabilities in transitive packages early:

```bash
npm audit
```

See the repository's `SECURITY.md` for vulnerability reporting guidelines.
