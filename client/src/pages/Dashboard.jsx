import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { analyticsAPI, settingsAPI } from '../api';
import ProgressChart from '../components/ProgressChart';
import LeetCodeProfile from '../components/LeetCodeProfile';
import { useTheme } from '../context/ThemeContext';

function Dashboard() {
    const [stats, setStats] = useState(null);
    const [weeklyData, setWeeklyData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { theme, toggleTheme } = useTheme();

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const [dashboardData, weekly] = await Promise.all([
                analyticsAPI.getDashboard(),
                analyticsAPI.getWeekly(4),
            ]);
            setStats(dashboardData);
            setWeeklyData(weekly);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        );
    }

    const completionRate = stats?.totals?.completionRate || 0;

    return (
        <>
            <header className="page-header" style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.25rem' }}>Dashboard</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Track your LeetCode progress</p>
                </div>
                <div className="header-actions">
                    <button className="btn btn-secondary" onClick={toggleTheme}>
                        {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
                    </button>
                    <Link to="/settings" className="btn btn-secondary">Settings</Link>
                </div>
            </header>

            {error && <div className="toast error">{error}</div>}

            <div className="dashboard-grid" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                {/* 1. LeetCode Profile - Main Hero Section */}
                <div className="dashboard-card" style={{ gridColumn: '1 / -1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h3>🏆 LeetCode Progress</h3>
                        <a href="https://leetcode.com/progress/" target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary" style={{ fontSize: '0.8rem' }}>View on LeetCode ↗</a>
                    </div>
                    <LeetCodeProfile />
                </div>

                {/* 2. Key Stats Row */}
                <div className="stats-row">
                    <div className="stat-card">
                        <div className="stat-icon">📝</div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.totals?.problems || 0}</div>
                            <div className="stat-label">Total Problems</div>
                        </div>
                    </div>
                    <div className="stat-card success">
                        <div className="stat-icon">✅</div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.totals?.completed || 0}</div>
                            <div className="stat-label">Completed</div>
                        </div>
                    </div>
                    <div className="stat-card accent">
                        <div className="stat-icon">📚</div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.totals?.playlists || 0}</div>
                            <div className="stat-label">Playlists</div>
                        </div>
                    </div>
                    <div className="stat-card warning">
                        <div className="stat-icon">🔥</div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.streak || 0}</div>
                            <div className="stat-label">Day Streak</div>
                        </div>
                    </div>
                </div>

                {/* 3. Detailed Stats Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                    {/* Weekly Progress Chart */}
                    <div className="dashboard-card wide" style={{ gridColumn: 'span 2' }}>
                        <h3>Weekly Activity</h3>
                        <ProgressChart data={weeklyData} />
                    </div>

                    {/* Completion Rate */}
                    <div className="dashboard-card">
                        <h3>Overall Progress</h3>
                        <div className="progress-ring-container">
                            <svg className="progress-ring" viewBox="0 0 120 120">
                                <circle
                                    className="progress-ring-bg"
                                    cx="60" cy="60" r="50"
                                />
                                <circle
                                    className="progress-ring-fill"
                                    cx="60" cy="60" r="50"
                                    strokeDasharray={`${completionRate * 3.14} 314`}
                                />
                            </svg>
                            <div className="progress-ring-text">
                                <span className="progress-ring-value">{completionRate}%</span>
                                <span className="progress-ring-label">Complete</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                    {/* Difficulty Breakdown */}
                    <div className="dashboard-card">
                        <h3>By Difficulty</h3>
                        <div className="difficulty-bars">
                            {stats?.difficulties?.map(d => {
                                const pct = stats.totals.problems > 0
                                    ? Math.round((d.count / stats.totals.problems) * 100)
                                    : 0;
                                return (
                                    <div key={d.difficulty} className="difficulty-bar-row">
                                        <span className={`difficulty-label ${d.difficulty.toLowerCase()}`}>
                                            {d.difficulty}
                                        </span>
                                        <div className="difficulty-bar-track">
                                            <div
                                                className={`difficulty-bar-fill ${d.difficulty.toLowerCase()}`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                        <span className="difficulty-count">{d.count}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Platform Distribution */}
                    <div className="dashboard-card">
                        <h3>By Platform</h3>
                        <div className="platform-list">
                            {stats?.platforms?.map(p => (
                                <div key={p.platform} className="platform-item">
                                    <span className="platform-name">{p.platform}</span>
                                    <div className="platform-stats">
                                        <span className="platform-count">{p.count}</span>
                                        <span className="platform-completed">
                                            ({p.completed} solved)
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default Dashboard;
