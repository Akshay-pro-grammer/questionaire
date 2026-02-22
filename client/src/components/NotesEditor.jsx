/**
 * NotesEditor Component
 * Markdown editor with preview for problem notes
 */

import { useState, useEffect } from 'react';

function NotesEditor({ notes, onSave, onClose }) {
    const [content, setContent] = useState(notes || '');
    const [showPreview, setShowPreview] = useState(false);
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        setSaving(true);
        try {
            await onSave(content);
            onClose();
        } catch (err) {
            console.error('Failed to save notes:', err);
        } finally {
            setSaving(false);
        }
    };

    // Simple markdown to HTML conversion (basic support)
    const renderMarkdown = (text) => {
        if (!text) return '<p class="notes-empty">No notes yet...</p>';

        return text
            // Code blocks
            .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
            // Inline code
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            // Bold
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            // Italic
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            // Links
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
            // Headers
            .replace(/^### (.+)$/gm, '<h4>$1</h4>')
            .replace(/^## (.+)$/gm, '<h3>$1</h3>')
            .replace(/^# (.+)$/gm, '<h2>$1</h2>')
            // Lists
            .replace(/^- (.+)$/gm, '<li>$1</li>')
            .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
            // Line breaks
            .replace(/\n/g, '<br>');
    };

    return (
        <div className="notes-editor">
            <div className="notes-tabs">
                <button
                    className={`notes-tab ${!showPreview ? 'active' : ''}`}
                    onClick={() => setShowPreview(false)}
                >
                    ✏️ Edit
                </button>
                <button
                    className={`notes-tab ${showPreview ? 'active' : ''}`}
                    onClick={() => setShowPreview(true)}
                >
                    👁️ Preview
                </button>
            </div>

            {showPreview ? (
                <div
                    className="notes-preview"
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
                />
            ) : (
                <textarea
                    className="notes-textarea"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Add your notes here...&#10;&#10;Supports basic markdown:&#10;- **bold**, *italic*, `code`&#10;- # Headers&#10;- [links](url)&#10;- Lists with -"
                    autoFocus
                />
            )}

            <div className="notes-actions">
                <button
                    className="btn btn-secondary"
                    onClick={onClose}
                >
                    Cancel
                </button>
                <button
                    className="btn btn-primary"
                    onClick={handleSave}
                    disabled={saving}
                >
                    {saving ? 'Saving...' : 'Save Notes'}
                </button>
            </div>
        </div>
    );
}

export default NotesEditor;
