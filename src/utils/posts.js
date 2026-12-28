const postModules = import.meta.glob('../posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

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

function createExcerpt(content, maxLength = 180) {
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

function loadPosts() {
  return Object.entries(postModules)
    .map(([filePath, rawContent]) => {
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
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

const cachedPosts = loadPosts();

export function getAllPosts() {
  return cachedPosts;
}

export function getPostBySlug(slug) {
  return cachedPosts.find((post) => post.slug === slug);
}
