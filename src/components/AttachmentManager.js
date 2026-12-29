import { useRef, useState } from 'react';
import {
  MAX_LOCAL_FILE_SIZE,
  createExternalAttachment,
  formatFileSize,
  readFileAsAttachment,
  toMarkdownSnippet,
} from '../utils/attachments.js';
import { deleteBlobFromStore } from '../utils/blobStore.js';
import './AttachmentManager.css';

export default function AttachmentManager({
  attachments = [],
  onChange,
  onInsertMarkdown,
}) {
  const fileInputRef = useRef(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkName, setLinkName] = useState('');
  const [attError, setAttError] = useState('');

  const handleFileChange = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    setAttError('');
    const added = [];
    const errors = [];

    for (const file of files) {
      try {
        const attachment = await readFileAsAttachment(file);
        added.push(attachment);
      } catch (err) {
        errors.push(err.message);
      }
    }

    if (added.length > 0) {
      onChange([...attachments, ...added]);
    }
    if (errors.length > 0) {
      setAttError(errors.join(' '));
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddExternal = () => {
    try {
      setAttError('');
      const attachment = createExternalAttachment({
        url: linkUrl,
        name: linkName,
      });
      onChange([...attachments, attachment]);
      setLinkUrl('');
      setLinkName('');
    } catch (err) {
      setAttError(err.message);
    }
  };

  const handleRemove = (id) => {
    const target = attachments.find((item) => item.id === id);
    if (target && target.storage === 'idb') {
      deleteBlobFromStore(id);
    }
    onChange(attachments.filter((item) => item.id !== id));
  };

  return (
    <section className="attachment_manager" aria-label="Post attachments">
      <div className="attachment_manager_header">
        <span className="field_label">Attachments</span>
        <span className="attachment_hint">
          Upload from local folder (max {formatFileSize(MAX_LOCAL_FILE_SIZE)}) or link from GitHub, Google Drive, Figma, YouTube, Notion, etc.
        </span>
      </div>

      {attError && (
        <div className="add_post_error" role="alert">
          {attError}
        </div>
      )}

      <div className="attachment_inputs">
        <div className="attachment_local_box">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="attachment_file_input"
            aria-label="Upload local attachment"
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="toolbar_btn attachment_upload_btn"
            onClick={() => fileInputRef.current?.click()}
          >
            + Upload from Local Folder
          </button>
        </div>

        <div className="attachment_url_row">
          <input
            type="url"
            className="field_input attachment_url_input"
            aria-label="External attachment URL"
            placeholder="Paste URL (GitHub, Google Drive, Figma, YouTube, image...)"
            value={linkUrl}
            onChange={(e) => {
              setLinkUrl(e.target.value);
              if (attError) setAttError('');
            }}
          />
          <input
            type="text"
            className="field_input attachment_label_input"
            aria-label="External attachment label"
            placeholder="Label (optional)"
            value={linkName}
            onChange={(e) => setLinkName(e.target.value)}
          />
          <button
            type="button"
            className="toolbar_btn attachment_add_btn"
            onClick={handleAddExternal}
          >
            Add Link
          </button>
        </div>
      </div>

      {attachments.length > 0 && (
        <ul className="attachment_editor_list">
          {attachments.map((item) => (
            <li key={item.id} className="attachment_editor_item">
              <div className="attachment_item_info">
                <span className="attachment_source_badge">{item.source}</span>
                <span className="attachment_item_name">{item.name}</span>
                {item.size ? (
                  <span className="attachment_item_size">
                    ({formatFileSize(item.size)})
                  </span>
                ) : null}
              </div>

              <div className="attachment_item_actions">
                {onInsertMarkdown && (
                  <button
                    type="button"
                    className="toolbar_btn"
                    onClick={() => onInsertMarkdown(toMarkdownSnippet(item))}
                  >
                    Insert in MD
                  </button>
                )}
                <button
                  type="button"
                  className="attachment_remove_btn"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => handleRemove(item.id)}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
