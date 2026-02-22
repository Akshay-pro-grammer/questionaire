import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { playlistAPI, problemAPI, tagsAPI, analyticsAPI, topicsAPI } from '../api';
import ProblemItem from '../components/ProblemItem';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import NotesEditor from '../components/NotesEditor';

function Playlist() {
    const { id } = useParams();
    const [playlist, setPlaylist] = useState(null);
    const [problems, setProblems] = useState([]);
    const [allTags, setAllTags] = useState([]);
    const [playlistStats, setPlaylistStats] = useState(null);
    const [topics, setTopics] = useState([]);
    const [collapsedTopics, setCollapsedTopics] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (error) {
            const timer = setTimeout(() => setError(null), 3000);
            return () => clearTimeout(timer);
        }
    }, [error]);

    // Filter state
    const [filters, setFilters] = useState({});
    const [revisionMode, setRevisionMode] = useState(false);

    // Add problem modal
    const [showAddModal, setShowAddModal] = useState(false);
    const [formUrls, setFormUrls] = useState('');
    const [formDifficulty, setFormDifficulty] = useState('');
    const [formTopicId, setFormTopicId] = useState('');
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [batchResult, setBatchResult] = useState(null);

    // Notes modal
    const [showNotesModal, setShowNotesModal] = useState(false);
    const [selectedProblem, setSelectedProblem] = useState(null);

    // Create Topic modal
    const [showTopicModal, setShowTopicModal] = useState(false);
    const [topicName, setTopicName] = useState('');

    // Fetch playlist and problems
    const fetchData = useCallback(async (filterParams = {}) => {
        try {
            setLoading(true);

            // Apply revision mode filter
            const effectiveFilters = { ...filterParams };
            if (revisionMode) {
                effectiveFilters.completed = 'true';
            }

            const [playlistData, problemsData, tags, stats] = await Promise.all([
                playlistAPI.getOne(id),
                problemAPI.getByPlaylist(id, effectiveFilters),
                tagsAPI.getAll().catch(() => []),
                analyticsAPI.getPlaylistStats(id).catch(() => null),
            ]);
            setPlaylist(playlistData);
            setProblems(problemsData);
            setAllTags(tags);
            setPlaylistStats(stats);
            if (playlistData.topics) {
                setTopics(playlistData.topics);
            }
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [id, revisionMode]);

    useEffect(() => {
        fetchData(filters);
    }, [fetchData, filters]);

    // Handle filter changes
    const handleFilterChange = (newFilters) => {
        setFilters(newFilters);
    };

    // Count valid URLs in textarea
    const getUrlCount = () => {
        if (!formUrls.trim()) return 0;
        return formUrls.split('\n').filter(url => url.trim()).length;
    };

    // Add problems (single or batch)
    const handleAddProblems = async (e) => {
        e.preventDefault();

        const urls = formUrls.split('\n').map(u => u.trim()).filter(Boolean);

        if (urls.length === 0) {
            setFormError('Please enter at least one problem URL');
            return;
        }

        setSubmitting(true);
        setFormError('');
        setBatchResult(null);

        try {
            const result = await problemAPI.addBatch(id, urls, formDifficulty || undefined);

            // If topic selected, update added problems
            if (formTopicId && result.added.length > 0) {
                await Promise.all(result.added.map(p => problemAPI.update(p.id, { topicId: formTopicId })));
                // Update local state for topic
                result.added = result.added.map(p => ({ ...p, topic_id: parseInt(formTopicId) }));
            }

            // Update problems list with newly added
            if (result.added.length > 0) {
                setProblems([...result.added.reverse(), ...problems]);

                // Update playlist stats
                setPlaylist(prev => ({
                    ...prev,
                    total_problems: prev.total_problems + result.added.length,
                    completion_percentage: Math.round(
                        (prev.completed_count / (prev.total_problems + result.added.length)) * 100
                    )
                }));
            }

            // Show result summary if there were skipped/failed items
            if (result.skipped.length > 0 || result.failed.length > 0) {
                setBatchResult(result);
            } else {
                resetAddForm();
            }
        } catch (err) {
            setFormError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleOpenAddModal = (topicId = '') => {
        setFormTopicId(topicId ? String(topicId) : '');
        setShowAddModal(true);
    };

    const resetAddForm = () => {
        setShowAddModal(false);
        setFormUrls('');
        setFormDifficulty('');
        setFormTopicId('');
        setFormError('');
        setBatchResult(null);
    };

    // Toggle completion
    const handleToggle = async (problemId) => {
        const problem = problems.find(p => p.id === problemId);
        const wasCompleted = problem.completed;

        // Optimistic update
        setProblems(problems.map(p =>
            p.id === problemId ? { ...p, completed: !p.completed } : p
        ));

        const newCompletedCount = wasCompleted
            ? playlist.completed_count - 1
            : playlist.completed_count + 1;

        setPlaylist(prev => ({
            ...prev,
            completed_count: newCompletedCount,
            completion_percentage: Math.round((newCompletedCount / prev.total_problems) * 100)
        }));

        try {
            await problemAPI.toggleComplete(problemId);
        } catch (err) {
            // Revert on error
            setProblems(problems);
            setPlaylist(prev => ({
                ...prev,
                completed_count: wasCompleted ? prev.completed_count : prev.completed_count - 1,
                completion_percentage: wasCompleted
                    ? Math.round((prev.completed_count / prev.total_problems) * 100)
                    : Math.round(((prev.completed_count - 1) / prev.total_problems) * 100)
            }));
            setError(err.message);
        }
    };

    // Delete problem
    const handleDelete = async (problemId) => {
        const problem = problems.find(p => p.id === problemId);

        try {
            await problemAPI.delete(problemId);
            setProblems(problems.filter(p => p.id !== problemId));

            const newTotal = playlist.total_problems - 1;
            const newCompleted = problem.completed
                ? playlist.completed_count - 1
                : playlist.completed_count;

            setPlaylist(prev => ({
                ...prev,
                total_problems: newTotal,
                completed_count: newCompleted,
                completion_percentage: newTotal > 0
                    ? Math.round((newCompleted / newTotal) * 100)
                    : 0
            }));
        } catch (err) {
            setError(err.message);
        }
    };

    // Notes
    const handleOpenNotes = (problem) => {
        setSelectedProblem(problem);
        setShowNotesModal(true);
    };

    const handleSaveNotes = async (notes) => {
        await problemAPI.updateNotes(selectedProblem.id, notes);
        setProblems(problems.map(p =>
            p.id === selectedProblem.id ? { ...p, notes } : p
        ));
    };

    // Topic Management
    const handleCreateTopic = async (e) => {
        e.preventDefault();
        try {
            const newTopic = await topicsAPI.create(id, topicName);
            setTopics([...topics, newTopic]);
            setShowTopicModal(false);
            setTopicName('');
        } catch (err) {
            setError(err.message);
        }
    };

    const handleDeleteTopic = async (topicId) => {
        if (!window.confirm('Are you sure? Problems in this topic will move to Uncategorized.')) return;
        try {
            await topicsAPI.delete(topicId);
            setTopics(topics.filter(t => t.id !== topicId));
            // Update problems locally
            setProblems(problems.map(p => p.topic_id === topicId ? { ...p, topic_id: null } : p));
        } catch (err) {
            setError(err.message);
        }
    };

    const toggleTopic = (topicId) => {
        setCollapsedTopics(prev => ({ ...prev, [topicId]: !prev[topicId] }));
    };

    // Group problems by topic
    const getProblemsByTopic = () => {
        const grouped = {};

        // Initialize with empty arrays for all topics to ensure order
        topics.forEach(t => grouped[t.id] = []);
        grouped['uncategorized'] = [];

        problems.forEach(p => {
            const tId = p.topic_id || 'uncategorized';
            if (!grouped[tId]) grouped[tId] = []; // specific topic might have been deleted but still on problem locally?
            grouped[tId].push(p);
        });

        return grouped;
    };

    if (loading && !playlist) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        );
    }

    if (!playlist) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">🔍</div>
                <h3>Playlist not found</h3>
                <Link to="/" className="btn btn-primary">Go Home</Link>
            </div>
        );
    }

    const progressClass = playlist.completion_percentage === 100 ? 'complete' : '';
    const urlCount = getUrlCount();

    return (
        <>
            {/* Page Header */}
            <div style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                    <div>
                        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', lineHeight: 1.2 }}>
                            {playlist.name}
                        </h1>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>
                                {playlist.completed_count} / {playlist.total_problems} completed
                            </span>
                            <span style={{
                                fontWeight: 600,
                                color: playlist.completion_percentage === 100 ? 'var(--success)' : 'var(--accent-primary)',
                                background: 'rgba(255,255,255,0.05)',
                                padding: '0.2rem 0.6rem',
                                borderRadius: '100px',
                                fontSize: '0.9rem'
                            }}>
                                {playlist.completion_percentage}%
                            </span>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button className="btn btn-secondary" onClick={() => setShowTopicModal(true)}>
                            + New Topic
                        </button>
                        <button className="btn btn-primary" onClick={() => handleOpenAddModal()}>
                            + Add Problems
                        </button>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="progress-bar" style={{ height: '8px', background: 'var(--bg-tertiary)', borderRadius: '100px' }}>
                    <div
                        className={`progress-bar-fill ${progressClass}`}
                        style={{ width: `${playlist.completion_percentage}%` }}
                    />
                </div>

                {/* Difficulty breakdown */}
                {playlistStats && playlistStats.difficulties?.length > 0 && (
                    <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', fontSize: '0.85rem', flexWrap: 'wrap' }}>
                        {playlistStats.difficulties.map(d => (
                            <span key={d.difficulty} className={`difficulty-badge ${d.difficulty.toLowerCase()}`}>
                                {d.difficulty}: {d.completed}/{d.count}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {error && (
                <div className="toast error" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>{error}</span>
                    <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', marginLeft: '1rem' }}>✕</button>
                </div>
            )}

            {/* <SearchBar
                onFilterChange={handleFilterChange}
                tags={allTags}
                showRevisionMode={true}
                revisionMode={revisionMode}
                onRevisionModeChange={setRevisionMode}
            /> */}

            {problems.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📝</div>
                    <h3>{Object.keys(filters).length > 0 ? 'No matching problems' : 'No problems yet'}</h3>
                    <p>{Object.keys(filters).length > 0 ? 'Try adjusting your filters' : 'Add your first coding problem to this playlist!'}</p>
                    {Object.keys(filters).length === 0 && (
                        <button className="btn btn-primary" onClick={() => handleOpenAddModal()}>
                            + Add Problems
                        </button>
                    )}
                </div>
            ) : (
                <div className="problem-list">
                    {/* Render Topics */}
                    {topics.map(topic => {
                        const topicProblems = getProblemsByTopic()[topic.id] || [];
                        // Always show topics even if empty, as per user request

                        const isCollapsed = !collapsedTopics[topic.id];

                        return (
                            <div key={topic.id} className="topic-section" style={{ marginBottom: '1.5rem' }}>
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    marginBottom: '0.5rem',
                                    paddingBottom: '0.25rem',
                                    borderBottom: '1px solid var(--border-color)'
                                }}>
                                    <button
                                        onClick={() => toggleTopic(topic.id)}
                                        style={{
                                            background: 'none',
                                            border: 'none',
                                            cursor: 'pointer',
                                            marginRight: '0.5rem',
                                            color: 'var(--text-secondary)',
                                            fontSize: '1.2rem',
                                            lineHeight: 1
                                        }}
                                    >
                                        {isCollapsed ? '►' : '▼'}
                                    </button>
                                    <h3 style={{ margin: 0, fontSize: '1.1rem', flex: 1, color: 'var(--accent-primary)' }}>
                                        {topic.name}
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginLeft: '0.5rem', fontWeight: 400 }}>
                                            ({topicProblems.length})
                                        </span>
                                    </h3>
                                    <button
                                        onClick={() => handleOpenAddModal(topic.id)}
                                        className="btn-icon"
                                        style={{ color: 'var(--primary)', opacity: 0.9, marginRight: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}
                                        title="Add Problem to Topic"
                                    >
                                        + Add
                                    </button>
                                    <button
                                        onClick={() => handleDeleteTopic(topic.id)}
                                        className="btn-icon"
                                        style={{ color: 'var(--text-muted)', opacity: 0.7 }}
                                        title="Delete Topic"
                                    >
                                        🗑️
                                    </button>
                                </div>

                                {!isCollapsed && (
                                    <div className="topic-problems">
                                        {topicProblems.map(problem => (
                                            <ProblemItem
                                                key={problem.id}
                                                problem={problem}
                                                onToggle={handleToggle}
                                                onDelete={handleDelete}
                                                onNotesClick={handleOpenNotes}
                                            />
                                        ))}
                                        {topicProblems.length === 0 && (
                                            <div style={{
                                                padding: '1.5rem',
                                                textAlign: 'center',
                                                color: 'var(--text-muted)',
                                                background: 'var(--bg-secondary)',
                                                borderRadius: 'var(--radius-sm)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                gap: '0.5rem'
                                            }}>
                                                <span>No problems in this topic yet</span>
                                                <button
                                                    className="btn btn-sm btn-outline"
                                                    onClick={() => handleOpenAddModal(topic.id)}
                                                >
                                                    + Add Problem
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {/* Render Uncategorized */}
                    {(() => {
                        const uncategorized = getProblemsByTopic()['uncategorized'] || [];
                        if (uncategorized.length === 0) return null;

                        return (
                            <div className="topic-section">
                                {topics.length > 0 && (
                                    <h3 style={{
                                        fontSize: '1rem',
                                        marginBottom: '0.5rem',
                                        color: 'var(--text-secondary)',
                                        borderBottom: '1px solid var(--border-color)',
                                        paddingBottom: '0.25rem'
                                    }}>
                                        Uncategorized ({uncategorized.length})
                                    </h3>
                                )}
                                {uncategorized.map(problem => (
                                    <ProblemItem
                                        key={problem.id}
                                        problem={problem}
                                        onToggle={handleToggle}
                                        onDelete={handleDelete}
                                        onNotesClick={handleOpenNotes}
                                    />
                                ))}
                            </div>
                        );
                    })()}
                </div>
            )}

            {/* Add Problems Modal */}
            <Modal
                isOpen={showAddModal}
                onClose={resetAddForm}
                title="Add Problems"
            >
                <form onSubmit={handleAddProblems}>
                    <div className="form-group">
                        <label className="form-label">
                            Problem URLs <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(one per line)</span>
                        </label>
                        <textarea
                            className="form-input"
                            placeholder={`https://leetcode.com/problems/two-sum/\nhttps://codeforces.com/problemset/problem/1/A\nhttps://www.codechef.com/problems/TEST`}
                            value={formUrls}
                            onChange={(e) => setFormUrls(e.target.value)}
                            rows={6}
                            autoFocus
                            style={{ resize: 'vertical', minHeight: '120px' }}
                        />
                        {urlCount > 0 && (
                            <small style={{ color: 'var(--accent-primary)', marginTop: '0.5rem', display: 'block' }}>
                                {urlCount} URL{urlCount !== 1 ? 's' : ''} detected
                            </small>
                        )}
                    </div>

                    <div className="form-group">
                        <label className="form-label">
                            Topic <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
                        </label>
                        <select
                            className="form-select"
                            value={formTopicId}
                            onChange={(e) => setFormTopicId(e.target.value)}
                        >
                            <option value="">Uncategorized</option>
                            {topics.map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label">
                            Default Difficulty <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
                        </label>
                        <select
                            className="form-select"
                            value={formDifficulty}
                            onChange={(e) => setFormDifficulty(e.target.value)}
                        >
                            <option value="">Auto-detect / None</option>
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                        </select>
                    </div>

                    {formError && <p className="form-error">{formError}</p>}

                    {batchResult && (
                        <div style={{
                            background: 'var(--bg-tertiary)',
                            padding: '1rem',
                            borderRadius: 'var(--radius-md)',
                            marginBottom: '1rem',
                            fontSize: '0.875rem'
                        }}>
                            <div style={{ color: 'var(--success)', marginBottom: '0.5rem' }}>
                                ✓ {batchResult.added.length} added successfully
                            </div>
                            {batchResult.skipped.length > 0 && (
                                <div style={{ color: 'var(--warning)', marginBottom: '0.25rem' }}>
                                    ⚠ {batchResult.skipped.length} skipped (duplicates)
                                </div>
                            )}
                            {batchResult.failed.length > 0 && (
                                <div style={{ color: 'var(--error)' }}>
                                    ✕ {batchResult.failed.length} failed
                                </div>
                            )}
                        </div>
                    )}

                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={resetAddForm}
                        >
                            {batchResult ? 'Done' : 'Cancel'}
                        </button>
                        {!batchResult && (
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={submitting || urlCount === 0}
                            >
                                {submitting ? 'Adding...' : `Add ${urlCount > 1 ? urlCount + ' Problems' : 'Problem'}`}
                            </button>
                        )}
                    </div>
                </form>
            </Modal>

            {/* Notes Modal */}
            <Modal
                isOpen={showNotesModal}
                onClose={() => setShowNotesModal(false)}
                title={`Notes: ${selectedProblem?.title || ''}`}
            >
                {selectedProblem && (
                    <NotesEditor
                        notes={selectedProblem.notes}
                        onSave={handleSaveNotes}
                        onClose={() => setShowNotesModal(false)}
                    />
                )}
            </Modal>

            {/* Create Topic Modal */}
            <Modal
                isOpen={showTopicModal}
                onClose={() => setShowTopicModal(false)}
                title="Create New Topic"
            >
                <form onSubmit={handleCreateTopic}>
                    <div className="form-group">
                        <label className="form-label">Topic Name</label>
                        <input
                            type="text"
                            className="form-input"
                            value={topicName}
                            onChange={(e) => setTopicName(e.target.value)}
                            placeholder="e.g., Arrays, Dynamic Programming"
                            autoFocus
                            required
                        />
                    </div>
                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setShowTopicModal(false)}
                        >
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary">
                            Create Topic
                        </button>
                    </div>
                </form>
            </Modal>
        </>
    );
}

export default Playlist;
