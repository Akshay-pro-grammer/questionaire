/**
 * Analytics Routes
 * Provides statistics and progress data
 */

import { Router } from 'express';
import db from '../db.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

/**
 * GET /api/analytics/dashboard
 * Get global dashboard statistics
 */
router.get('/dashboard', asyncHandler(async (req, res) => {
    // Total problems stats
    const totals = db.prepare(`
        SELECT 
            COUNT(*) as total_problems,
            SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as total_completed,
            COUNT(DISTINCT playlist_id) as total_playlists
        FROM problems
    `).get();

    // Platform distribution
    const platformStats = db.prepare(`
        SELECT 
            platform,
            COUNT(*) as count,
            SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
        FROM problems
        GROUP BY platform
        ORDER BY count DESC
    `).all();

    // Difficulty breakdown
    const difficultyStats = db.prepare(`
        SELECT 
            COALESCE(difficulty, 'Unknown') as difficulty,
            COUNT(*) as count,
            SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
        FROM problems
        GROUP BY difficulty
        ORDER BY 
            CASE difficulty 
                WHEN 'Easy' THEN 1 
                WHEN 'Medium' THEN 2 
                WHEN 'Hard' THEN 3 
                ELSE 4 
            END
    `).all();

    // Recent activity (last 7 days)
    const recentActivity = db.prepare(`
        SELECT 
            DATE(created_at) as date,
            COUNT(*) as added,
            SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
        FROM problems
        WHERE created_at >= DATE('now', '-7 days')
        GROUP BY DATE(created_at)
        ORDER BY date DESC
    `).all();

    // Streak calculation
    const dailyProgress = db.prepare(`
        SELECT date, problems_solved
        FROM daily_progress
        ORDER BY date DESC
        LIMIT 30
    `).all();

    let currentStreak = 0;
    const today = new Date().toISOString().split('T')[0];

    for (let i = 0; i < dailyProgress.length; i++) {
        const entry = dailyProgress[i];
        const expectedDate = new Date();
        expectedDate.setDate(expectedDate.getDate() - i);
        const expected = expectedDate.toISOString().split('T')[0];

        if (entry.date === expected && entry.problems_solved > 0) {
            currentStreak++;
        } else if (i === 0 && entry.date !== today) {
            // Today hasn't been recorded yet, check if yesterday was active
            continue;
        } else {
            break;
        }
    }

    res.json({
        totals: {
            problems: totals.total_problems || 0,
            completed: totals.total_completed || 0,
            playlists: totals.total_playlists || 0,
            completionRate: totals.total_problems > 0
                ? Math.round((totals.total_completed / totals.total_problems) * 100)
                : 0,
        },
        platforms: platformStats,
        difficulties: difficultyStats,
        recentActivity,
        streak: currentStreak,
    });
}));

/**
 * GET /api/analytics/weekly
 * Get weekly progress data for charts
 */
router.get('/weekly', asyncHandler(async (req, res) => {
    const weeks = parseInt(req.query.weeks) || 4;

    const weeklyData = db.prepare(`
        SELECT 
            strftime('%Y-W%W', created_at) as week,
            COUNT(*) as added,
            SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
        FROM problems
        WHERE created_at >= DATE('now', '-' || ? || ' weeks')
        GROUP BY strftime('%Y-W%W', created_at)
        ORDER BY week
    `).all(weeks);

    // Fill in missing weeks
    const result = [];
    const now = new Date();

    for (let i = weeks - 1; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - (i * 7));
        const weekNum = getWeekNumber(date);
        const weekStr = `${date.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;

        const existing = weeklyData.find(w => w.week === weekStr);
        result.push({
            week: weekStr,
            added: existing?.added || 0,
            completed: existing?.completed || 0,
        });
    }

    res.json(result);
}));

/**
 * GET /api/analytics/playlist/:id
 * Get per-playlist analytics
 */
router.get('/playlist/:id', asyncHandler(async (req, res) => {
    const playlistId = parseInt(req.params.id);

    // Difficulty breakdown
    const difficultyStats = db.prepare(`
        SELECT 
            COALESCE(difficulty, 'Unknown') as difficulty,
            COUNT(*) as count,
            SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
        FROM problems
        WHERE playlist_id = ?
        GROUP BY difficulty
        ORDER BY 
            CASE difficulty 
                WHEN 'Easy' THEN 1 
                WHEN 'Medium' THEN 2 
                WHEN 'Hard' THEN 3 
                ELSE 4 
            END
    `).all(playlistId);

    // Platform breakdown
    const platformStats = db.prepare(`
        SELECT 
            platform,
            COUNT(*) as count,
            SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
        FROM problems
        WHERE playlist_id = ?
        GROUP BY platform
    `).all(playlistId);

    // Time stats
    const timeStats = db.prepare(`
        SELECT 
            DATE(created_at) as date,
            COUNT(*) as added,
            SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
        FROM problems
        WHERE playlist_id = ?
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 14
    `).all(playlistId);

    res.json({
        difficulties: difficultyStats,
        platforms: platformStats,
        timeStats,
    });
}));

/**
 * Helper: Get ISO week number
 */
function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

export default router;
