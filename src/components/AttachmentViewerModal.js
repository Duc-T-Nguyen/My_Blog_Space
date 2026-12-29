import { useEffect, useState } from 'react';
import {
  decodeDataUrlText,
  formatFileSize,
  getSafeAttachmentUrl,
  isTextAttachment,
} from '../utils/attachments.js';
import { getBlobFromStore, isIndexedDbAvailable } from '../utils/blobStore.js';
import './AttachmentViewerModal.css';

export default function AttachmentViewerModal({ attachment, resolvedUrl, onClose }) {
  const [textContent, setTextContent] = useState(null);
  const [loadingText, setLoadingText] = useState(false);

  const rawUrl = resolvedUrl || attachment?.url || '';
  const effectiveUrl = attachment
    ? getSafeAttachmentUrl(
        attachment,
        rawUrl,
        attachment.kind === 'image'
          ? 'image'
          : attachment.kind === 'pdf'
            ? 'pdf'
            : 'link'
      )
    : '';
  const isText = isTextAttachment(attachment);

  useEffect(() => {
    if (!attachment) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [attachment, onClose]);

  useEffect(() => {
    if (!attachment || !isText) {
      setTextContent(null);
      setLoadingText(false);
      return undefined;
    }

    let cancelled = false;
    setLoadingText(true);

    async function loadText() {
      try {
        if (attachment.isLocal && attachment.storage === 'idb' && isIndexedDbAvailable()) {
          const blob = await getBlobFromStore(attachment.id);
          if (blob && !cancelled) {
            const text = await blob.text();
            if (!cancelled) setTextContent(text);
            return;
          }
        }
        if (effectiveUrl.startsWith('data:')) {
          const decoded = decodeDataUrlText(effectiveUrl);
          if (!cancelled) setTextContent(decoded);
          return;
        }
        if (effectiveUrl.startsWith('blob:')) {
          const resp = await fetch(effectiveUrl);
          const text = await resp.text();
          if (!cancelled) setTextContent(text);
          return;
        }
        if (!cancelled) setTextContent('');
      } catch {
        if (!cancelled) setTextContent('');
      } finally {
        if (!cancelled) setLoadingText(false);
      }
    }

    loadText();
    return () => {
      cancelled = true;
    };
  }, [attachment, isText, effectiveUrl]);

  if (!attachment) {
    return null;
  }

  return (
    <div
      className="viewer_backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Full view of ${attachment.name}`}
      onClick={onClose}
    >
      <div className="viewer_modal" onClick={(e) => e.stopPropagation()}>
        <header className="viewer_header">
          <div className="viewer_title_group">
            <span className="attachment_source_badge">{attachment.source || 'File'}</span>
            <h2 className="viewer_title">{attachment.name}</h2>
            {attachment.size ? (
              <span className="attachment_item_size">
                ({formatFileSize(attachment.size)})
              </span>
            ) : null}
          </div>

          <div className="viewer_header_actions">
            {effectiveUrl &&
              (attachment.isLocal ? (
                <a
                  href={effectiveUrl}
                  download={attachment.name}
                  className="viewer_btn viewer_btn_secondary"
                >
                  Download ↓
                </a>
              ) : (
                <a
                  href={effectiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="viewer_btn viewer_btn_secondary"
                >
                  Open Original ↗
                </a>
              ))}
            <button
              type="button"
              className="viewer_btn viewer_btn_primary"
              onClick={onClose}
              aria-label="Close full view"
            >
              Close ✕
            </button>
          </div>
        </header>

        <div className="viewer_body">
          {attachment.kind === 'image' && effectiveUrl ? (
            <img
              src={effectiveUrl}
              alt={attachment.name}
              className="viewer_full_image"
            />
          ) : attachment.kind === 'pdf' && effectiveUrl ? (
            <iframe
              src={effectiveUrl}
              title={attachment.name}
              className="viewer_pdf_frame"
              sandbox="allow-same-origin"
              referrerPolicy="no-referrer"
            />
          ) : isText ? (
            loadingText ? (
              <p className="viewer_placeholder">Loading file contents...</p>
            ) : (
              <pre className="viewer_text_content">
                <code>{textContent || '(Empty file)'}</code>
              </pre>
            )
          ) : (
            <div className="viewer_placeholder">
              <p>Preview is not available for this file type.</p>
              {effectiveUrl && (
                <a
                  href={effectiveUrl}
                  download={attachment.isLocal ? attachment.name : undefined}
                  target={attachment.isLocal ? undefined : '_blank'}
                  rel={attachment.isLocal ? undefined : 'noopener noreferrer'}
                  className="viewer_btn viewer_btn_primary"
                >
                  {attachment.isLocal ? 'Download File ↓' : 'Open File ↗'}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
