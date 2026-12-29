import { getAllRepos, getRepoBySlug } from '../data/repos.js';
import { serializeAttachmentsForStorage } from './attachments.js';
import { deleteBlobFromStore } from './blobStore.js';
import { createExcerpt, estimateReadTime, getPostBySlug } from './posts.js';

const THREADS_STORAGE_KEY = 'my_blog_space_repo_threads';
const DELETED_THREAD_POSTS_KEY = 'my_blog_space_deleted_thread_posts';

const INITIAL_THREAD_POSTS = {
  'my-blog-space': [
    {
      id: 'seed-my-blog-space-1',
      title: 'Repo Threads & Markdown Attachments Launch',
      date: '2026-12-28',
      content:
        'Added dedicated repository threads with connected Markdown post chains, 5 MB local file attachments backed by IndexedDB, and a full-screen viewer for PNGs, PDFs, and text files.',
      readTime: '1 min read',
      isSeeded: true,
    },
  ],
  'time-travel-proxy': [
    {
      id: 'seed-time-travel-proxy-1',
      title: 'Proxy Architecture & Replay Design Notes',
      date: '2026-12-18',
      content:
        'Initial design notes for intercepting HTTP traffic, storing timestamped request/response snapshots, and replaying historical responses deterministically.',
      readTime: '1 min read',
      isSeeded: true,
    },
  ],
};

function loadAllStoredThreads() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {};
  }
  try {
    const raw = window.localStorage.getItem(THREADS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveAllStoredThreads(threadsMap) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(threadsMap));
  }
}

function loadDeletedThreadIds() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return new Set();
  }
  try {
    const raw = window.localStorage.getItem(DELETED_THREAD_POSTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function saveDeletedThreadIds(idsSet) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(
      DELETED_THREAD_POSTS_KEY,
      JSON.stringify(Array.from(idsSet))
    );
  }
}

function buildOverviewPost(repo) {
  return {
    id: `starter-${repo.slug}`,
    title: `Thread Start: ${repo.displayName}`,
    date: repo.updatedAt,
    content: `${repo.description}\n\n- **Repository:** [${repo.name}](${repo.repoUrl})\n- **Primary Stack:** ${repo.language}\n- **Category:** ${repo.category}\n\nUse the composer below to add devlog updates, architecture notes, or milestones to this thread.`,
    readTime: '1 min read',
    isStarter: true,
    isOverview: true,
  };
}

function getEditableThreadEntriesForRepo(repoSlug) {
  const deletedIds = loadDeletedThreadIds();
  const storedMap = loadAllStoredThreads();
  const storedEntries = Array.isArray(storedMap[repoSlug]) ? storedMap[repoSlug] : [];
  const seededEntries = INITIAL_THREAD_POSTS[repoSlug] || [];

  const byId = new Map();
  for (const entry of seededEntries) {
    if (!deletedIds.has(entry.id)) {
      byId.set(entry.id, entry);
    }
  }
  for (const entry of storedEntries) {
    if (!deletedIds.has(entry.id)) {
      byId.set(entry.id, entry);
    }
  }

  return Array.from(byId.values());
}

export function getThreadPosts(repoSlug) {
  const repo = getRepoBySlug(repoSlug);
  if (!repo) return [];

  const posts = [buildOverviewPost(repo)];

  if (Array.isArray(repo.linkedPostSlugs)) {
    for (const postSlug of repo.linkedPostSlugs) {
      const blogPost = getPostBySlug(postSlug);
      if (blogPost) {
        posts.push({
          id: `linked-${blogPost.slug}`,
          title: blogPost.title,
          date: blogPost.date,
          content: blogPost.content,
          readTime: blogPost.readTime,
          blogPostSlug: blogPost.slug,
          isStarter: true,
        });
      }
    }
  }

  return [...posts, ...getEditableThreadEntriesForRepo(repoSlug)];
}

export function getAllThreadFeedPosts() {
  const repos = getAllRepos();
  const items = [];

  for (const repo of repos) {
    const entries = getEditableThreadEntriesForRepo(repo.slug);
    for (const entry of entries) {
      items.push({
        ...entry,
        repoSlug: repo.slug,
        repoName: repo.displayName,
        summary: entry.summary || createExcerpt(entry.content || ''),
        tags: Array.isArray(entry.tags) ? entry.tags : [],
      });
    }
  }

  return items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function getThreadPostById(repoSlug, postId) {
  return getEditableThreadEntriesForRepo(repoSlug).find((entry) => entry.id === postId);
}

export function getThreadPostCount(repoSlug) {
  return getThreadPosts(repoSlug).length;
}

export function addThreadPost(repoSlug, { title, content, date, attachments = [] }) {
  const cleanTitle = (title || '').trim();
  const cleanContent = (content || '').trim();
  const cleanDate = (date || new Date().toISOString().slice(0, 10)).trim();

  const entry = {
    id: `thread-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle || 'Thread Update',
    date: cleanDate,
    content: cleanContent,
    readTime: estimateReadTime(cleanContent),
    attachments: serializeAttachmentsForStorage(attachments),
    isUserCreated: true,
  };

  const storedMap = loadAllStoredThreads();
  const existing = Array.isArray(storedMap[repoSlug]) ? storedMap[repoSlug] : [];
  storedMap[repoSlug] = [...existing, entry];
  saveAllStoredThreads(storedMap);

  return entry;
}

export function updateThreadPost(
  repoSlug,
  postId,
  { title, content, date, summary = '', tags = [], attachments = [] }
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

  const updated = {
    id: postId,
    title: cleanTitle || 'Thread Update',
    date: cleanDate,
    summary: String(summary || '').trim() || createExcerpt(cleanContent),
    tags: cleanTags,
    content: cleanContent,
    readTime: estimateReadTime(cleanContent),
    attachments: serializeAttachmentsForStorage(attachments),
    isUserCreated: true,
  };

  const storedMap = loadAllStoredThreads();
  const existing = Array.isArray(storedMap[repoSlug]) ? storedMap[repoSlug] : [];
  const filtered = existing.filter((entry) => entry.id !== postId);
  storedMap[repoSlug] = [...filtered, updated];
  saveAllStoredThreads(storedMap);

  return updated;
}

export function deleteThreadPost(repoSlug, postId) {
  const storedMap = loadAllStoredThreads();
  const existing = Array.isArray(storedMap[repoSlug]) ? storedMap[repoSlug] : [];
  const target = existing.find((entry) => entry.id === postId);
  if (target && Array.isArray(target.attachments)) {
    for (const att of target.attachments) {
      if (att && att.storage === 'idb' && att.id) {
        deleteBlobFromStore(att.id);
      }
    }
  }
  storedMap[repoSlug] = existing.filter((entry) => entry.id !== postId);
  saveAllStoredThreads(storedMap);

  const isSeeded = (INITIAL_THREAD_POSTS[repoSlug] || []).some((e) => e.id === postId);
  if (isSeeded) {
    const deletedIds = loadDeletedThreadIds();
    deletedIds.add(postId);
    saveDeletedThreadIds(deletedIds);
  }
}
