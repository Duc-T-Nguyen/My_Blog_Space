import { getRepoBySlug } from '../data/repos.js';
import { serializeAttachmentsForStorage } from './attachments.js';
import { estimateReadTime, getPostBySlug } from './posts.js';

const THREADS_STORAGE_KEY = 'my_blog_space_repo_threads';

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

function buildStarterPosts(repo) {
  const starter = [
    {
      id: `starter-${repo.slug}`,
      title: `Thread Start: ${repo.displayName}`,
      date: repo.updatedAt,
      content: `${repo.description}\n\n- **Repository:** [${repo.name}](${repo.repoUrl})\n- **Primary Stack:** ${repo.language}\n- **Category:** ${repo.category}\n\nUse the composer below to add devlog updates, architecture notes, or milestones to this thread.`,
      readTime: '1 min read',
      isStarter: true,
    },
  ];

  if (Array.isArray(repo.linkedPostSlugs)) {
    for (const postSlug of repo.linkedPostSlugs) {
      const blogPost = getPostBySlug(postSlug);
      if (blogPost) {
        starter.push({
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

  return starter;
}

export function getThreadPosts(repoSlug) {
  const repo = getRepoBySlug(repoSlug);
  if (!repo) return [];

  const starterPosts = buildStarterPosts(repo);
  const storedMap = loadAllStoredThreads();
  const userEntries = Array.isArray(storedMap[repoSlug]) ? storedMap[repoSlug] : [];

  return [...starterPosts, ...userEntries];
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

export function deleteThreadPost(repoSlug, postId) {
  const storedMap = loadAllStoredThreads();
  const existing = Array.isArray(storedMap[repoSlug]) ? storedMap[repoSlug] : [];
  storedMap[repoSlug] = existing.filter((entry) => entry.id !== postId);
  saveAllStoredThreads(storedMap);
}
