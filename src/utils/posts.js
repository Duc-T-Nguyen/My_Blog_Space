import { serializeAttachmentsForStorage } from './attachments.js';
import { deleteBlobFromStore } from './blobStore.js';

const postModules = import.meta.glob('../posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const STORAGE_KEY = 'my_blog_space_user_posts';
const DELETED_STORAGE_KEY = 'my_blog_space_deleted_posts';
const FORBIDDEN_FRONTMATTER_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  if (!match) {
    return { data: {}, content: normalized.trim() };
  }

  const [, yamlBlock, body] = match;
  const data = {};
  let currentListKey = null;

  for (const line of yamlBlock.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    if (currentListKey && trimmed.startsWith('- ')) {
      data[currentListKey].push(stripQuotes(trimmed.slice(2)));
      continue;
    }

    const colonIndex = trimmed.indexOf(':');
    if (colonIndex === -1) {
      currentListKey = null;
      continue;
    }

    const key = trimmed.slice(0, colonIndex).trim();
    if (!key || FORBIDDEN_FRONTMATTER_KEYS.has(key)) {
      currentListKey = null;
      continue;
    }
    const rawValue = trimmed.slice(colonIndex + 1).trim();

    if (rawValue === '') {
      data[key] = [];
      currentListKey = key;
    } else if (rawValue.startsWith('[') && rawValue.endsWith(']')) {
      const inner = rawValue.slice(1, -1).trim();
      data[key] = inner
        ? inner.split(',').map((item) => stripQuotes(item)).filter(Boolean)
        : [];
      currentListKey = null;
    } else {
      data[key] = stripQuotes(rawValue);
      currentListKey = null;
    }
  }

  return { data, content: body.trim() };
}

export function estimateReadTime(content) {
  const words = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`>\-[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

export function createExcerpt(content, maxLength = 180) {
  const plain = content
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^#+\s+/gm, '')
    .replace(/[*_`>-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) {
    return plain;
  }
  return `${plain.slice(0, maxLength).trimEnd()}...`;
}

function escapeYamlString(value) {
  const str = String(value || '').trim();
  if (/[:#[\]{}&*!|>'"%@`]/.test(str)) {
    return JSON.stringify(str);
  }
  return str;
}

export function buildMarkdownDocument({
  title,
  date,
  summary,
  tags = [],
  content,
  attachments = [],
}) {
  const cleanTags = tags.map((tag) => tag.trim()).filter(Boolean);
  const frontmatterLines = [
    '---',
    `title: ${escapeYamlString(title || 'Untitled Post')}`,
    `date: ${date || new Date().toISOString().slice(0, 10)}`,
  ];

  if (summary && summary.trim()) {
    frontmatterLines.push(`summary: ${escapeYamlString(summary)}`);
  }

  if (cleanTags.length > 0) {
    frontmatterLines.push(`tags: [${cleanTags.join(', ')}]`);
  }

  const bodyLines = [(content || '').trim()];
  const externalAttachments = attachments.filter((item) => !item.isLocal && item.url);
  if (externalAttachments.length > 0) {
    bodyLines.push('', '## Attachments', '');
    for (const item of externalAttachments) {
      bodyLines.push(`- [${item.name}](${item.url}) (${item.source})`);
    }
  }

  frontmatterLines.push('---', '', ...bodyLines, '');
  return frontmatterLines.join('\n');
}

function loadStaticPosts() {
  return Object.entries(postModules).map(([filePath, rawContent]) => {
    const fileName = filePath.split('/').pop().replace(/\.md$/, '');
    const { data, content } = parseFrontmatter(rawContent);
    const slug = data.slug || fileName;
    const tags = Array.isArray(data.tags)
      ? data.tags
      : data.tags
        ? [data.tags]
        : [];

    return {
      slug,
      title: data.title || slug,
      date: data.date || '',
      summary: data.summary || createExcerpt(content),
      tags,
      readTime: data.readTime || estimateReadTime(content),
      content,
    };
  });
}

const staticPosts = loadStaticPosts();

function loadUserPosts() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadDeletedSlugs() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return new Set();
  }
  try {
    const raw = window.localStorage.getItem(DELETED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function saveDeletedSlugs(slugsSet) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(
      DELETED_STORAGE_KEY,
      JSON.stringify(Array.from(slugsSet))
    );
  }
}

export function saveUserPost({
  title,
  date,
  summary,
  tags = [],
  content,
  slug,
  attachments = [],
}) {
  const cleanTitle = (title || '').trim();
  const cleanContent = (content || '').trim();
  const cleanDate = (date || new Date().toISOString().slice(0, 10)).trim();
  const cleanTags = Array.isArray(tags)
    ? tags.map((t) => t.trim()).filter(Boolean)
    : String(tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  const baseSlug = slugify(slug || cleanTitle) || `post-${Date.now()}`;
  const existingAll = getAllPosts();
  let finalSlug = baseSlug;
  let suffix = 2;
  while (existingAll.some((p) => p.slug === finalSlug)) {
    finalSlug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const newPost = {
    slug: finalSlug,
    title: cleanTitle || finalSlug,
    date: cleanDate,
    summary: (summary || '').trim() || createExcerpt(cleanContent),
    tags: cleanTags,
    readTime: estimateReadTime(cleanContent),
    content: cleanContent,
    attachments: serializeAttachmentsForStorage(attachments),
    isUserCreated: true,
  };

  const userPosts = loadUserPosts();
  userPosts.unshift(newPost);

  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(userPosts));
  }

  return newPost;
}

export function updatePost(
  originalSlug,
  { title, date, summary, tags = [], content, attachments = [] }
) {
  const cleanTitle = (title || '').trim();
  const cleanContent = (content || '').trim();
  const cleanDate = (date || new Date().toISOString().slice(0, 10)).trim();
  const cleanTags = Array.isArray(tags)
    ? tags.map((t) => t.trim()).filter(Boolean)
    : String(tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  const updatedPost = {
    slug: originalSlug,
    title: cleanTitle || originalSlug,
    date: cleanDate,
    summary: (summary || '').trim() || createExcerpt(cleanContent),
    tags: cleanTags,
    readTime: estimateReadTime(cleanContent),
    content: cleanContent,
    attachments: serializeAttachmentsForStorage(attachments),
    isUserCreated: true,
  };

  const userPosts = loadUserPosts().filter((post) => post.slug !== originalSlug);
  userPosts.unshift(updatedPost);

  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(userPosts));
  }

  return updatedPost;
}

export function deletePost(slug) {
  if (!slug) return false;

  const existing = getPostBySlug(slug);
  if (existing && Array.isArray(existing.attachments)) {
    for (const att of existing.attachments) {
      if (att && att.storage === 'idb' && att.id) {
        deleteBlobFromStore(att.id);
      }
    }
  }

  const userPosts = loadUserPosts().filter((post) => post.slug !== slug);
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(userPosts));
  }

  if (staticPosts.some((post) => post.slug === slug)) {
    const deleted = loadDeletedSlugs();
    deleted.add(slug);
    saveDeletedSlugs(deleted);
  }

  return true;
}

export function getAllPosts() {
  const userPosts = loadUserPosts();
  const deletedSlugs = loadDeletedSlugs();
  const bySlug = new Map();

  for (const post of staticPosts) {
    if (!deletedSlugs.has(post.slug)) {
      bySlug.set(post.slug, post);
    }
  }
  for (const post of userPosts) {
    if (!deletedSlugs.has(post.slug)) {
      bySlug.set(post.slug, post);
    }
  }

  return Array.from(bySlug.values()).sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );
}

export function getPostBySlug(slug) {
  return getAllPosts().find((post) => post.slug === slug);
}
