function ProblemItem({ problem, onToggle, onDelete, onNotesClick }) {
    const handleToggle = () => {
        onToggle(problem.id);
    };

    const handleDelete = (e) => {
        e.stopPropagation();
        onDelete(problem.id);
    };

    const handleNotesClick = (e) => {
        e.stopPropagation();
        if (onNotesClick) {
            onNotesClick(problem);
        }
    };

    const getDifficultyClass = (difficulty) => {
        if (!difficulty) return '';
        const lower = difficulty.toLowerCase();
        if (lower === 'easy') return 'easy';
        if (lower === 'medium') return 'medium';
        if (lower === 'hard') return 'hard';
        return '';
    };

    const platformIcons = {
        'LeetCode': '🟡',
        'Codeforces': '🔵',
        'CodeChef': '⭐',
        'HackerRank': '🟢',
        'GeeksForGeeks': '🟣',
        'Other': '🔘',
    };

    return (
        <div className={`problem-row ${problem.completed ? 'completed' : ''}`}>
            {/* Checkbox Column */}
            <div className="problem-row__checkbox">
                <label className="custom-checkbox">
                    <input
                        type="checkbox"
                        checked={!!problem.completed}
                        onChange={handleToggle}
                    />
                    <span className="custom-checkbox__box"></span>
                </label>
            </div>

            {/* Content Column */}
            <div className="problem-row__content">
                <a
                    href={problem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="problem-row__title"
                    onClick={(e) => e.stopPropagation()}
                >
                    {problem.title}
                </a>
                <div className="problem-row__meta">
                    <span className="problem-row__platform">
                        {platformIcons[problem.platform] || '🔘'} {problem.platform}
                    </span>
                    {problem.difficulty && (
                        <span className={`difficulty-badge ${getDifficultyClass(problem.difficulty)}`}>
                            {problem.difficulty}
                        </span>
                    )}
                </div>
                {problem.tags && problem.tags.length > 0 && (
                    <div className="problem-row__tags">
                        {problem.tags.map(tag => (
                            <span key={tag} className="problem-row__tag">{tag}</span>
                        ))}
                    </div>
                )}
            </div>

            {/* Actions Column */}
            <div className="problem-row__actions">
                <button
                    type="button"
                    className="icon-btn"
                    onClick={handleNotesClick}
                    title={problem.notes ? 'View notes' : 'Add notes'}
                >
                    {problem.notes ? '📝' : '📋'}
                </button>
                <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    onClick={handleDelete}
                    title="Remove"
                >
                    ✕
                </button>
            </div>
        </div>
    );
}

export default ProblemItem;
