import { useNavigate } from 'react-router-dom';

function PlaylistCard({ playlist, onRename, onDelete }) {
    const navigate = useNavigate();

    const handleClick = () => {
        navigate(`/playlist/${playlist.id}`);
    };

    const handleRename = (e) => {
        e.stopPropagation();
        onRename(playlist);
    };

    const handleDelete = (e) => {
        e.stopPropagation();
        onDelete(playlist);
    };

    const progressClass = playlist.completion_percentage === 100 ? 'complete' : '';

    return (
        <div className="card playlist-card" onClick={handleClick}>
            <div className="playlist-card-header">
                <h3 className="playlist-card-title">{playlist.name}</h3>
                <div className="playlist-card-actions">
                    <button className="btn-icon" onClick={handleRename} title="Rename">
                        ✏️
                    </button>
                    <button className="btn-icon" onClick={handleDelete} title="Delete">
                        🗑️
                    </button>
                </div>
            </div>

            <div className="playlist-card-stats">
                <span>{playlist.completed_count} / {playlist.total_problems} problems</span>
                <span className="playlist-card-percentage">{playlist.completion_percentage}%</span>
            </div>

            <div className="progress-bar">
                <div
                    className={`progress-bar-fill ${progressClass}`}
                    style={{ width: `${playlist.completion_percentage}%` }}
                />
            </div>
        </div>
    );
}

export default PlaylistCard;
