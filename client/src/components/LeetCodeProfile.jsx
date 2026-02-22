/**
 * LeetCode Profile Component
 * Displays LeetCode user stats fetched from public API
 */

import { useState, useEffect } from 'react';
import { settingsAPI } from '../api';

function LeetCodeProfile() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const data = await settingsAPI.getLeetCodeProfile();
            if (data.error) {
                setError(data.error);
                if (data.requiresSetup) {
                    setProfile({ requiresSetup: true });
                }
            } else {
                setProfile(data);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="leetcode-loading">Loading profile...</div>;
    }

    if (profile?.requiresSetup) {
        return (
            <div className="leetcode-setup">
                <p>No LeetCode username configured.</p>
                <a href="/settings" className="btn btn-secondary btn-sm">
                    Configure in Settings
                </a>
            </div>
        );
    }

    if (error && !profile) {
        return (
            <div className="leetcode-error">
                <p>{error}</p>
            </div>
        );
    }

    if (!profile) {
        return null;
    }

    return (
        <div className="leetcode-profile">
            <div className="leetcode-header">
                <div className="leetcode-avatar">
                    👤
                </div>
                <div className="leetcode-info">
                    <div className="leetcode-username">{profile.username}</div>
                    {profile.realName && (
                        <div className="leetcode-realname">{profile.realName}</div>
                    )}
                    {profile.ranking && (
                        <div className="leetcode-ranking">Rank #{profile.ranking.toLocaleString()}</div>
                    )}
                </div>
            </div>

            <div className="leetcode-stats">
                <div className="leetcode-stat">
                    <span className="leetcode-stat-value">{profile.solved?.total || 0}</span>
                    <span className="leetcode-stat-label">Total Solved</span>
                </div>
                <div className="leetcode-stat easy">
                    <span className="leetcode-stat-value">{profile.solved?.easy || 0}</span>
                    <span className="leetcode-stat-label">Easy</span>
                </div>
                <div className="leetcode-stat medium">
                    <span className="leetcode-stat-value">{profile.solved?.medium || 0}</span>
                    <span className="leetcode-stat-label">Medium</span>
                </div>
                <div className="leetcode-stat hard">
                    <span className="leetcode-stat-value">{profile.solved?.hard || 0}</span>
                    <span className="leetcode-stat-label">Hard</span>
                </div>
            </div>
        </div>
    );
}

export default LeetCodeProfile;
