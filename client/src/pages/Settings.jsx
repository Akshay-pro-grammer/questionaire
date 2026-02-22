import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { settingsAPI, importExportAPI } from '../api';
import { useTheme } from '../context/ThemeContext';

function Settings() {
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);
    const { theme, toggleTheme } = useTheme();

    // Form states
    const [leetcodeUsername, setLeetcodeUsername] = useState('');
    const [dailyGoal, setDailyGoal] = useState(3);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const data = await settingsAPI.get();
            setSettings(data);
            setLeetcodeUsername(data.leetcode_username || '');
            setDailyGoal(data.daily_goal || 3);
        } catch (err) {
            showMessage('error', err.message);
        } finally {
            setLoading(false);
        }
    };

    const showMessage = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage(null), 3000);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await settingsAPI.update({
                leetcode_username: leetcodeUsername || null,
                daily_goal: dailyGoal,
                theme,
            });
            showMessage('success', 'Settings saved!');
        } catch (err) {
            showMessage('error', err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleExportBackup = async () => {
        try {
            const backup = await importExportAPI.exportBackup();
            const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `playlist-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showMessage('success', 'Backup exported!');
        } catch (err) {
            showMessage('error', err.message);
        }
    };

    const handleImportBackup = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const text = await file.text();
            const backup = JSON.parse(text);
            const result = await importExportAPI.importBackup(backup);
            showMessage('success', `Imported: ${result.results.playlists.added} playlists, ${result.results.problems.added} problems`);
        } catch (err) {
            showMessage('error', 'Failed to import backup: ' + err.message);
        }
        e.target.value = '';
    };

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <>
            <div className="page-header" style={{ marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>⚙️ Settings</h1>
            </div>

            {message && (
                <div className={`toast ${message.type}`}>{message.text}</div>
            )}

            <div className="settings-container">
                {/* Theme */}
                <div className="settings-section">
                    <h3>Appearance</h3>
                    <div className="settings-row">
                        <label>Theme</label>
                        <button className="btn btn-secondary" onClick={toggleTheme}>
                            {theme === 'dark' ? '☀️ Switch to Light' : '🌙 Switch to Dark'}
                        </button>
                    </div>
                </div>

                {/* LeetCode Integration */}
                <div className="settings-section">
                    <h3>LeetCode Integration</h3>
                    <div className="settings-row">
                        <label htmlFor="leetcode-username">LeetCode Username</label>
                        <input
                            id="leetcode-username"
                            type="text"
                            className="form-input"
                            value={leetcodeUsername}
                            onChange={(e) => setLeetcodeUsername(e.target.value)}
                            placeholder="Enter your LeetCode username"
                        />
                    </div>
                    <p className="settings-hint">
                        Your public LeetCode profile will be displayed on the dashboard.
                    </p>
                </div>

                {/* Goals */}
                <div className="settings-section">
                    <h3>Daily Goal</h3>
                    <div className="settings-row">
                        <label htmlFor="daily-goal">Problems per day</label>
                        <select
                            id="daily-goal"
                            className="form-select"
                            value={dailyGoal}
                            onChange={(e) => setDailyGoal(parseInt(e.target.value))}
                        >
                            {[1, 2, 3, 5, 7, 10].map(n => (
                                <option key={n} value={n}>{n} {n === 1 ? 'problem' : 'problems'}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Backup/Restore */}
                <div className="settings-section">
                    <h3>Data Management</h3>
                    <div className="settings-row">
                        <label>Export Backup</label>
                        <button className="btn btn-secondary" onClick={handleExportBackup}>
                            📥 Download Backup
                        </button>
                    </div>
                    <div className="settings-row">
                        <label>Import Backup</label>
                        <label className="btn btn-secondary file-input-label">
                            📤 Upload Backup
                            <input
                                type="file"
                                accept=".json"
                                onChange={handleImportBackup}
                                style={{ display: 'none' }}
                            />
                        </label>
                    </div>
                    <p className="settings-hint">
                        Backup includes all playlists, problems, tags, and settings.
                    </p>
                </div>

                {/* Save Button */}
                <div className="settings-actions">
                    <button
                        className="btn btn-primary"
                        onClick={handleSave}
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save Settings'}
                    </button>
                </div>
            </div>
        </>
    );
}

export default Settings;
