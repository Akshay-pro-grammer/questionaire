import { useState, useEffect } from 'react';
import { playlistAPI } from '../api';
import PlaylistCard from '../components/PlaylistCard';
import Modal from '../components/Modal';

function Home() {
    const [playlists, setPlaylists] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showRenameModal, setShowRenameModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedPlaylist, setSelectedPlaylist] = useState(null);
    const [formName, setFormName] = useState('');
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Fetch playlists
    useEffect(() => {
        fetchPlaylists();
    }, []);

    const fetchPlaylists = async () => {
        try {
            setLoading(true);
            const data = await playlistAPI.getAll();
            setPlaylists(data);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Create playlist
    const handleCreate = async (e) => {
        e.preventDefault();
        if (!formName.trim()) {
            setFormError('Please enter a playlist name');
            return;
        }

        setSubmitting(true);
        setFormError('');

        try {
            const newPlaylist = await playlistAPI.create(formName.trim());
            setPlaylists([newPlaylist, ...playlists]);
            setShowCreateModal(false);
            setFormName('');
        } catch (err) {
            setFormError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Rename playlist
    const openRenameModal = (playlist) => {
        setSelectedPlaylist(playlist);
        setFormName(playlist.name);
        setFormError('');
        setShowRenameModal(true);
    };

    const handleRename = async (e) => {
        e.preventDefault();
        if (!formName.trim()) {
            setFormError('Please enter a playlist name');
            return;
        }

        setSubmitting(true);
        setFormError('');

        try {
            const updated = await playlistAPI.rename(selectedPlaylist.id, formName.trim());
            setPlaylists(playlists.map(p => p.id === updated.id ? updated : p));
            setShowRenameModal(false);
            setFormName('');
            setSelectedPlaylist(null);
        } catch (err) {
            setFormError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete playlist
    const openDeleteModal = (playlist) => {
        setSelectedPlaylist(playlist);
        setShowDeleteModal(true);
    };

    const handleDelete = async () => {
        setSubmitting(true);

        try {
            await playlistAPI.delete(selectedPlaylist.id);
            setPlaylists(playlists.filter(p => p.id !== selectedPlaylist.id));
            setShowDeleteModal(false);
            setSelectedPlaylist(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <header className="header">
                <h1>📚 Coding Playlist Tracker</h1>
                <button className="btn btn-primary" onClick={() => {
                    setFormName('');
                    setFormError('');
                    setShowCreateModal(true);
                }}>
                    + New Playlist
                </button>
            </header>

            {error && (
                <div className="toast error">{error}</div>
            )}

            {loading ? (
                <div className="loading">
                    <div className="spinner"></div>
                </div>
            ) : playlists.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📋</div>
                    <h3>No playlists yet</h3>
                    <p>Create your first playlist to start tracking coding problems!</p>
                    <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                        + Create Playlist
                    </button>
                </div>
            ) : (
                <div className="playlist-grid">
                    {playlists.map(playlist => (
                        <PlaylistCard
                            key={playlist.id}
                            playlist={playlist}
                            onRename={openRenameModal}
                            onDelete={openDeleteModal}
                        />
                    ))}
                </div>
            )}

            {/* Create Modal */}
            <Modal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                title="Create New Playlist"
            >
                <form onSubmit={handleCreate}>
                    <div className="form-group">
                        <label className="form-label">Playlist Name</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="e.g., LeetCode 75, Blind 75..."
                            value={formName}
                            onChange={(e) => setFormName(e.target.value)}
                            autoFocus
                        />
                        {formError && <p className="form-error">{formError}</p>}
                    </div>
                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setShowCreateModal(false)}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={submitting}
                        >
                            {submitting ? 'Creating...' : 'Create'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Rename Modal */}
            <Modal
                isOpen={showRenameModal}
                onClose={() => setShowRenameModal(false)}
                title="Rename Playlist"
            >
                <form onSubmit={handleRename}>
                    <div className="form-group">
                        <label className="form-label">New Name</label>
                        <input
                            type="text"
                            className="form-input"
                            value={formName}
                            onChange={(e) => setFormName(e.target.value)}
                            autoFocus
                        />
                        {formError && <p className="form-error">{formError}</p>}
                    </div>
                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setShowRenameModal(false)}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={submitting}
                        >
                            {submitting ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Modal */}
            <Modal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                title="Delete Playlist"
            >
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                    Are you sure you want to delete "<strong>{selectedPlaylist?.name}</strong>"?
                    This will also remove all problems in this playlist. This action cannot be undone.
                </p>
                <div className="form-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setShowDeleteModal(false)}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="btn btn-danger"
                        onClick={handleDelete}
                        disabled={submitting}
                    >
                        {submitting ? 'Deleting...' : 'Delete'}
                    </button>
                </div>
            </Modal>
        </>
    );
}

export default Home;
