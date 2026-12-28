---
title: Building a Fast Blog with React and Vite
date: 2026-12-20
summary: Why Vite's import.meta.glob makes static Markdown blogs fast, simple, and easy to maintain without a backend.
tags: [react, vite, architecture]
---

Moving from a heavy bundler to **Vite** makes local development noticeably faster and keeps the build configuration minimal.

## Why Static Markdown Files?

For a personal blog, storing posts alongside your source code has several practical advantages:

| Benefit | Description |
| ------- | ----------- |
| Version control | Every draft and edit is tracked in Git. |
| Zero backend | Deploy anywhere static sites are hosted. |
| Fast loads | Posts are bundled cleanly at build time. |

> Keep the publishing workflow frictionless—the easier it is to write a post, the more consistently you'll publish.

## Next Improvements to Consider

- Add tag filtering and search on the Content Page.
- Wire the light/dark toggle to global CSS variables.
- Generate an RSS feed during the production build.
