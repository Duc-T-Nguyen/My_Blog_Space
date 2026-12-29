import { useEffect, useState } from 'react';
import {
  formatFileSize,
  getSafeAttachmentUrl,
  isTextAttachment,
} from '../utils/attachments.js';
import { getBlobFromStore, isIndexedDbAvailable } from '../utils/blobStore.js';
import AttachmentViewerModal from './AttachmentViewerModal.js';
import './AttachmentList.css';

export default function AttachmentList({ attachments = [] }) {
  const [resolvedUrls, setResolvedUrls] = useState({});
  const [expandedItem, setExpandedItem] = useState(null);

  useEffect(() => {
    if (!attachments || attachments.length === 0 || !isIndexedDbAvailable()) {
      return undefined;
    }

    const itemsToLoad = attachments.filter(
      (item) => item.isLocal && item.storage === 'idb' && !item.url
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

  if (!attachments || attachments.length === 0) {
    return null;
  }

  return (
    <section className="attachment_list_section" aria-label="Attached files and links">
      <h3 className="attachment_list_heading">
        Attachments ({attachments.length})
      </h3>

      <div className="attachment_list_grid">
        {attachments.map((item) => {
          const rawUrl = item.url || resolvedUrls[item.id] || '';
          const effectiveUrl = getSafeAttachmentUrl(
            item,
            rawUrl,
            item.kind === 'image' ? 'image' : item.kind === 'pdf' ? 'pdf' : 'link'
          );
          const canExpand =
            (item.kind === 'image' && Boolean(effectiveUrl)) ||
            (item.kind === 'pdf' && Boolean(effectiveUrl)) ||
            isTextAttachment(item);

          return (
            <div key={item.id} className="attachment_card">
              {item.kind === 'image' && effectiveUrl && (
                <button
                  type="button"
                  className="attachment_image_btn"
                  onClick={() =>
                    setExpandedItem({ attachment: item, resolvedUrl: effectiveUrl })
                  }
                  aria-label={`Expand ${item.name}`}
                >
                  <img
                    src={effectiveUrl}
                    alt={item.name}
                    className="attachment_image_preview"
                  />
                </button>
              )}

              <div className="attachment_card_body">
                <div className="attachment_card_meta">
                  <span className="attachment_source_badge">{item.source}</span>
                  {item.size ? (
                    <span className="attachment_item_size">
                      {formatFileSize(item.size)}
                    </span>
                  ) : null}
                </div>

                <p className="attachment_card_name">{item.name}</p>

                <div className="attachment_card_actions">
                  {canExpand && (
                    <button
                      type="button"
                      className="attachment_expand_btn"
                      onClick={() =>
                        setExpandedItem({ attachment: item, resolvedUrl: effectiveUrl })
                      }
                      aria-label={`View full file ${item.name}`}
                    >
                      {item.kind === 'image' ? 'Expand Image ⤢' : 'View Full File ⤢'}
                    </button>
                  )}

                  {item.isLocal ? (
                    effectiveUrl ? (
                      <a
                        href={effectiveUrl}
                        download={item.name}
                        className="attachment_action_link"
                      >
                        Download ↓
                      </a>
                    ) : (
                      <span className="attachment_item_size">Loading file...</span>
                    )
                  ) : (
                    <a
                      href={effectiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="attachment_action_link"
                    >
                      Open in {item.source} ↗
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <AttachmentViewerModal
        attachment={expandedItem?.attachment || null}
        resolvedUrl={expandedItem?.resolvedUrl || ''}
        onClose={() => setExpandedItem(null)}
      />
    </section>
  );
}
