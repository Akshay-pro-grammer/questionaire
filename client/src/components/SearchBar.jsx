/**
 * SearchBar Component
 * Search input with filter dropdowns for platform, difficulty, completion, and sorting
 */

import { useState, useEffect } from 'react';

const PLATFORMS = ['All', 'LeetCode', 'Codeforces', 'CodeChef', 'HackerRank', 'GeeksForGeeks', 'Other'];
const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'];
const COMPLETION = [
    { value: '', label: 'All' },
    { value: 'true', label: 'Completed' },
    { value: 'false', label: 'Unsolved' },
];
const SORT_OPTIONS = [
    { value: 'created_desc', label: 'Newest First' },
    { value: 'created_asc', label: 'Oldest First' },
    { value: 'difficulty_asc', label: 'Difficulty (Easy→Hard)' },
    { value: 'difficulty_desc', label: 'Difficulty (Hard→Easy)' },
    { value: 'unsolved_first', label: 'Unsolved First' },
    { value: 'title_asc', label: 'Title A-Z' },
];

function SearchBar({
    onFilterChange,
    tags = [],
    showRevisionMode = false,
    revisionMode = false,
    onRevisionModeChange
}) {
    const [search, setSearch] = useState('');
    const [platform, setPlatform] = useState('');
    const [difficulty, setDifficulty] = useState('');
    const [completed, setCompleted] = useState('');
    const [tag, setTag] = useState('');
    const [sort, setSort] = useState('created_desc');
    const [showFilters, setShowFilters] = useState(false);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            emitChange();
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    // Immediate change for selects
    useEffect(() => {
        emitChange();
    }, [platform, difficulty, completed, tag, sort]);

    const emitChange = () => {
        onFilterChange({
            search,
            platform: platform || undefined,
            difficulty: difficulty || undefined,
            completed: completed || undefined,
            tag: tag || undefined,
            sort,
        });
    };

    const clearFilters = () => {
        setSearch('');
        setPlatform('');
        setDifficulty('');
        setCompleted('');
        setTag('');
        setSort('created_desc');
    };

    const hasActiveFilters = search || platform || difficulty || completed || tag || sort !== 'created_desc';

    return (
        <div className="search-bar">
            <div className="search-row">
                <div className="search-input-wrapper">
                    <input
                        type="text"
                        className="form-input search-input"
                        placeholder="Search problems..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                        <button
                            className="search-clear"
                            onClick={() => setSearch('')}
                        >
                            ✕
                        </button>
                    )}
                </div>

                <button
                    className={`btn btn-secondary filter-toggle ${showFilters ? 'active' : ''}`}
                    onClick={() => setShowFilters(!showFilters)}
                >
                    🔽 Filters {hasActiveFilters && '•'}
                </button>

                {showRevisionMode && (
                    <button
                        className={`btn ${revisionMode ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => onRevisionModeChange(!revisionMode)}
                    >
                        📚 Revision Mode
                    </button>
                )}
            </div>

            {showFilters && (
                <div className="filter-row">
                    <select
                        className="form-select filter-select"
                        value={platform}
                        onChange={(e) => setPlatform(e.target.value)}
                    >
                        <option value="">Platform</option>
                        {PLATFORMS.slice(1).map(p => (
                            <option key={p} value={p}>{p}</option>
                        ))}
                    </select>

                    <select
                        className="form-select filter-select"
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value)}
                    >
                        <option value="">Difficulty</option>
                        {DIFFICULTIES.slice(1).map(d => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </select>

                    <select
                        className="form-select filter-select"
                        value={completed}
                        onChange={(e) => setCompleted(e.target.value)}
                    >
                        {COMPLETION.map(c => (
                            <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                    </select>

                    {tags.length > 0 && (
                        <select
                            className="form-select filter-select"
                            value={tag}
                            onChange={(e) => setTag(e.target.value)}
                        >
                            <option value="">All Tags</option>
                            {tags.map(t => (
                                <option key={t.id} value={t.name}>{t.name}</option>
                            ))}
                        </select>
                    )}

                    <select
                        className="form-select filter-select"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                    >
                        {SORT_OPTIONS.map(s => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                    </select>

                    {hasActiveFilters && (
                        <button
                            className="btn btn-secondary btn-sm"
                            onClick={clearFilters}
                        >
                            Clear
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

export default SearchBar;
