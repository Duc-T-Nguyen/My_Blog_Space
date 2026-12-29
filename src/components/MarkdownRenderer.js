import { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ATTACHMENT_SCHEME_RE } from '../utils/attachments.js';
import { getBlobFromStore, isIndexedDbAvailable } from '../utils/blobStore.js';
import AttachmentViewerModal from './AttachmentViewerModal.js';
import './MarkdownRenderer.css';

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon);/i;

function safeUrlTransform(url, key) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (
    /^https?:\/\//i.test(trimmed) ||
    ATTACHMENT_SCHEME_RE.test(trimmed) ||
    /^[#/.]/.test(trimmed)
  ) {
    return trimmed;
  }
  if (key === 'href' && /^mailto:/i.test(trimmed)) {
    return trimmed;
  }
  if (key === 'src' && (/^blob:/i.test(trimmed) || SAFE_DATA_IMAGE_RE.test(trimmed))) {
    return trimmed;
  }
  return '';
}

export default function MarkdownRenderer({ content, attachments = [] }) {
  const [resolvedUrls, setResolvedUrls] = useState({});
  const [viewerState, setViewerState] = useState(null);

  const attachmentById = useMemo(() => {
    const map = new Map();
    for (const item of attachments || []) {
      if (item && item.id) {
        map.set(item.id, item);
      }
    }
    return map;
  }, [attachments]);

  useEffect(() => {
    if (!attachments || attachments.length === 0 || !isIndexedDbAvailable()) {
      return undefined;
    }

    const itemsToLoad = attachments.filter(
      (item) => item && item.isLocal && item.storage === 'idb' && !item.url
    );
    if (itemsToLoad.length === 0) {
      return undefined;
    }

    let cancelled = false;
    const createdUrls = [];

    Promise.all(
      itemsToLoad.map(async (item) => {
        try {
          const blob = await getBlobFromStore(item.id);
          if (!blob || cancelled) return null;
          const objectUrl = URL.createObjectURL(blob);
          createdUrls.push(objectUrl);
          return [item.id, objectUrl];
        } catch {
          return null;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      const nextMap = {};
      for (const entry of entries) {
        if (entry) {
          nextMap[entry[0]] = entry[1];
        }
      }
      if (Object.keys(nextMap).length > 0) {
        setResolvedUrls((prev) => ({ ...prev, ...nextMap }));
      }
    });

    return () => {
      cancelled = true;
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [attachments]);

  const resolveAttachmentTarget = (rawUrl) => {
    const match = String(rawUrl || '').match(ATTACHMENT_SCHEME_RE);
    if (!match) return { attachment: null, url: rawUrl || '' };
    const id = match[1];
    const found = attachmentById.get(id) || null;
    const url = (found && found.url) || resolvedUrls[id] || '';
    return { attachment: found, url };
  };

  const components = {
    a({ href = '', children, ...props }) {
      const { attachment, url } = resolveAttachmentTarget(href);
      if (ATTACHMENT_SCHEME_RE.test(href)) {
        const displayName =
          attachment?.name || (typeof children === 'string' ? children : 'Attached file');
        const effectiveAttachment = attachment || {
          id: href.replace('attachment://', ''),
          name: displayName,
          source: 'Local File',
          kind: 'file',
          isLocal: true,
          url,
        };
        return (
          <button
            type="button"
            className="md_attachment_inline_btn"
            onClick={() =>
              setViewerState({ attachment: effectiveAttachment, resolvedUrl: url })
            }
          >
            {children || displayName} (View file ⤢)
          </button>
        );
      }

      const isExternal = /^https?:\/\//i.test(href);
      if (isExternal) {
        return (
          <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
            {children}
          </a>
        );
      }
      return (
        <a href={href} {...props}>
          {children}
        </a>
      );
    },

    img({ src = '', alt = '' }) {
      const { attachment, url } = resolveAttachmentTarget(src);
      const imageUrl = url || src;
      if (!imageUrl || ATTACHMENT_SCHEME_RE.test(imageUrl)) {
        return <span className="md_image_loading">Loading image {alt || ''}...</span>;
      }

      const imageAttachment = attachment || {
        id: `img-${imageUrl.slice(0, 24)}`,
        name: alt || 'Image',
        source: /^https?:\/\//i.test(imageUrl) ? 'Web Image' : 'Local File',
        kind: 'image',
        isLocal: !/^https?:\/\//i.test(imageUrl),
        url: imageUrl,
      };

      const openImage = () =>
        setViewerState({ attachment: imageAttachment, resolvedUrl: imageUrl });

      return (
        <span className="md_image_wrapper">
          <img
            src={imageUrl}
            alt={alt || imageAttachment.name}
            className="md_inline_image"
            onClick={openImage}
          />
          <button
            type="button"
            className="md_image_expand_btn"
            onClick={openImage}
            aria-label={`Expand ${alt || imageAttachment.name}`}
          >
            Expand ⤢
          </button>
        </span>
      );
    },
  };

  return (
    <>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={safeUrlTransform}
        components={components}
      >
        {content}
      </ReactMarkdown>

      <AttachmentViewerModal
        attachment={viewerState?.attachment || null}
        resolvedUrl={viewerState?.resolvedUrl || ''}
        onClose={() => setViewerState(null)}
      />
    </>
  );
}
