import { isIndexedDbAvailable, saveBlobToStore } from './blobStore.js';

export const MAX_LOCAL_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|avif|bmp|ico)(\?.*)?$/i;
const PDF_EXT_RE = /\.pdf(\?.*)?$/i;
const TEXT_EXT_RE = /\.(txt|md|markdown|json|csv|js|jsx|ts|tsx|py|java|c|cpp|h|css|html|xml|yml|yaml|sh|log)(\?.*)?$/i;
export const ATTACHMENT_SCHEME_RE = /^attachment:\/\/([a-zA-Z0-9_-]+)$/;
const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon);/i;
const SAFE_DATA_PDF_RE = /^data:application\/pdf;/i;
const SAFE_DATA_GENERAL_RE = /^data:[a-z0-9.+-]+\/[a-z0-9.+-]+(;charset=[^;,]+)?(;base64)?,/i;
const UNSAFE_DATA_MIME_RE = /^data:(text\/html|application\/xhtml\+xml|image\/svg\+xml|application\/javascript|text\/javascript)/i;

export function getSafeAttachmentUrl(attachment, resolvedUrl = '', context = 'link') {
  const candidate = String(resolvedUrl || attachment?.url || '').trim();
  if (!candidate) return '';

  if (attachment?.isLocal) {
    if (candidate.startsWith('blob:')) {
      return candidate;
    }
    if (context === 'image') {
      return SAFE_DATA_IMAGE_RE.test(candidate) ? candidate : '';
    }
    if (context === 'pdf') {
      return SAFE_DATA_PDF_RE.test(candidate) ? candidate : '';
    }
    if (UNSAFE_DATA_MIME_RE.test(candidate)) {
      return '';
    }
    return SAFE_DATA_GENERAL_RE.test(candidate) ? candidate : '';
  }

  return isSafeExternalUrl(candidate) ? candidate : '';
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${Number.isInteger(kb) ? kb : kb.toFixed(1)} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`;
}

export function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function detectExternalProvider(rawUrl) {
  try {
    const { hostname } = new URL(rawUrl.trim());
    const host = hostname.toLowerCase();
    if (host === 'github.com' || host.endsWith('.github.com') || host === 'gist.github.com') {
      return 'GitHub';
    }
    if (
      host === 'drive.google.com' ||
      host === 'docs.google.com' ||
      host === 'sheets.google.com' ||
      host === 'slides.google.com'
    ) {
      return 'Google Drive';
    }
    if (host === 'figma.com' || host.endsWith('.figma.com')) {
      return 'Figma';
    }
    if (host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be') {
      return 'YouTube';
    }
    if (host === 'notion.so' || host.endsWith('.notion.site')) {
      return 'Notion';
    }
    if (host === 'dropbox.com' || host.endsWith('.dropbox.com')) {
      return 'Dropbox';
    }
    return 'Web Link';
  } catch {
    return 'Web Link';
  }
}

function detectKindFromMimeOrName(mimeType = '', nameOrUrl = '') {
  if (mimeType.startsWith('image/') && mimeType !== 'image/svg+xml') {
    return 'image';
  }
  if (mimeType === 'application/pdf' || PDF_EXT_RE.test(nameOrUrl)) {
    return 'pdf';
  }
  if (IMAGE_EXT_RE.test(nameOrUrl)) {
    return 'image';
  }
  if (
    mimeType.startsWith('text/') ||
    mimeType === 'application/json' ||
    TEXT_EXT_RE.test(nameOrUrl)
  ) {
    return 'text';
  }
  return 'file';
}

export function isTextAttachment(attachment) {
  if (!attachment) return false;
  if (attachment.kind === 'text') return true;
  const mime = attachment.mimeType || '';
  return (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    TEXT_EXT_RE.test(attachment.name || '')
  );
}

export function decodeDataUrlText(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return '';
  }
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) return '';
  const meta = dataUrl.slice(0, commaIndex);
  const payload = dataUrl.slice(commaIndex + 1);
  try {
    if (meta.includes(';base64')) {
      const binary = atob(payload);
      const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
      return new TextDecoder('utf-8').decode(bytes);
    }
    return decodeURIComponent(payload);
  } catch {
    return '';
  }
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Failed to read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export async function readFileAsAttachment(file) {
  if (!file) {
    throw new Error('No file selected.');
  }
  if (file.size > MAX_LOCAL_FILE_SIZE) {
    throw new Error(
      `"${file.name}" exceeds the ${formatFileSize(MAX_LOCAL_FILE_SIZE)} local attachment limit.`
    );
  }

  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const kind = detectKindFromMimeOrName(file.type || '', file.name);
  const base = {
    id,
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    source: 'Local File',
    kind,
    isLocal: true,
  };

  if (
    isIndexedDbAvailable() &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  ) {
    try {
      await saveBlobToStore(id, file);
      return {
        ...base,
        url: URL.createObjectURL(file),
        storage: 'idb',
      };
    } catch {
      // Fall back to inline data URL if IndexedDB is unavailable/blocked
    }
  }

  const dataUrl = await readAsDataUrl(file);
  return {
    ...base,
    url: dataUrl,
    storage: 'inline',
  };
}

export function serializeAttachmentsForStorage(attachments = []) {
  if (!Array.isArray(attachments)) return [];
  return attachments.map((item) => {
    if (item && item.isLocal && item.storage === 'idb') {
      return {
        ...item,
        url: '',
      };
    }
    return item;
  });
}

export function createExternalAttachment({ url, name = '' }) {
  const trimmedUrl = String(url || '').trim();
  if (!isSafeExternalUrl(trimmedUrl)) {
    throw new Error('Please enter a valid http:// or https:// URL.');
  }

  const provider = detectExternalProvider(trimmedUrl);
  let fallbackName = trimmedUrl;
  try {
    const parsed = new URL(trimmedUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    fallbackName =
      segments.length > 0
        ? decodeURIComponent(segments[segments.length - 1])
        : parsed.hostname;
  } catch {
    fallbackName = trimmedUrl;
  }

  const cleanName = String(name || '').trim() || fallbackName;
  const kind = IMAGE_EXT_RE.test(trimmedUrl)
    ? 'image'
    : PDF_EXT_RE.test(trimmedUrl)
      ? 'pdf'
      : 'link';

  return {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    source: provider,
    kind,
    url: trimmedUrl,
    isLocal: false,
  };
}

export function toMarkdownSnippet(attachment) {
  const safeLabel = (attachment.name || 'attachment').replace(/[[\]]/g, '');
  const targetUrl =
    attachment.isLocal && attachment.id
      ? `attachment://${attachment.id}`
      : attachment.url;
  if (attachment.kind === 'image') {
    return `![${safeLabel}](${targetUrl})`;
  }
  return `[${safeLabel}](${targetUrl})`;
}
