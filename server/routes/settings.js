/**
 * Settings Routes
 * User settings and LeetCode profile fetching
 */

import { Router } from 'express';
import db from '../db.js';
import { asyncHandler, BadRequestError } from '../middleware/errorHandler.js';
import { validateMaxLength, validatePositiveInt, validateEnum } from '../middleware/validation.js';

const router = Router();

/**
 * GET /api/settings
 * Get user settings
 */
router.get('/', asyncHandler(async (req, res) => {
    let settings = db.prepare('SELECT * FROM user_settings WHERE id = 1').get();

    // Create default settings if not exists
    if (!settings) {
        db.prepare('INSERT OR IGNORE INTO user_settings (id) VALUES (1)').run();
        settings = db.prepare('SELECT * FROM user_settings WHERE id = 1').get();
    }

    res.json(settings);
}));

/**
 * PUT /api/settings
 * Update user settings
 */
router.put('/', asyncHandler(async (req, res) => {
    const { leetcode_username, theme, daily_goal } = req.body;

    const updates = [];
    const params = [];

    if (leetcode_username !== undefined) {
        const username = leetcode_username ? validateMaxLength(leetcode_username.trim(), 50, 'username') : null;
        updates.push('leetcode_username = ?');
        params.push(username);
    }

    if (theme !== undefined) {
        const validTheme = validateEnum(theme, ['dark', 'light'], 'theme');
        updates.push('theme = ?');
        params.push(validTheme || 'dark');
    }

    if (daily_goal !== undefined) {
        const goal = validatePositiveInt(daily_goal, 'daily_goal');
        updates.push('daily_goal = ?');
        params.push(goal || 3);
    }

    if (updates.length > 0) {
        updates.push('updated_at = CURRENT_TIMESTAMP');
        db.prepare(`UPDATE user_settings SET ${updates.join(', ')} WHERE id = 1`).run(...params);
    }

    const settings = db.prepare('SELECT * FROM user_settings WHERE id = 1').get();
    res.json(settings);
}));

/**
 * GET /api/settings/leetcode-profile
 * Fetch LeetCode profile data (public API)
 */
router.get('/leetcode-profile', asyncHandler(async (req, res) => {
    const settings = db.prepare('SELECT leetcode_username FROM user_settings WHERE id = 1').get();

    if (!settings?.leetcode_username) {
        return res.json({
            error: 'No LeetCode username configured',
            requiresSetup: true
        });
    }

    try {
        // Use LeetCode's public GraphQL API
        const response = await fetch('https://leetcode.com/graphql', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: `
                    query getUserProfile($username: String!) {
                        matchedUser(username: $username) {
                            username
                            profile {
                                realName
                                ranking
                                reputation
                            }
                            submitStats {
                                acSubmissionNum {
                                    difficulty
                                    count
                                }
                            }
                        }
                    }
                `,
                variables: { username: settings.leetcode_username }
            })
        });

        const data = await response.json();

        if (data.errors || !data.data?.matchedUser) {
            return res.json({
                error: 'User not found or API error',
                username: settings.leetcode_username,
            });
        }

        const user = data.data.matchedUser;
        const stats = user.submitStats?.acSubmissionNum || [];

        res.json({
            username: user.username,
            realName: user.profile?.realName,
            ranking: user.profile?.ranking,
            reputation: user.profile?.reputation,
            solved: {
                total: stats.find(s => s.difficulty === 'All')?.count || 0,
                easy: stats.find(s => s.difficulty === 'Easy')?.count || 0,
                medium: stats.find(s => s.difficulty === 'Medium')?.count || 0,
                hard: stats.find(s => s.difficulty === 'Hard')?.count || 0,
            }
        });
    } catch (error) {
        console.error('LeetCode API error:', error.message);
        res.json({
            error: 'Failed to fetch LeetCode profile',
            username: settings.leetcode_username,
        });
    }
}));

/**
 * GET /api/settings/daily-progress
 * Get daily progress for streak tracking
 */
router.get('/daily-progress', asyncHandler(async (req, res) => {
    const days = parseInt(req.query.days) || 30;

    const progress = db.prepare(`
        SELECT date, problems_solved
        FROM daily_progress
        WHERE date >= DATE('now', '-' || ? || ' days')
        ORDER BY date DESC
    `).all(days);

    res.json(progress);
}));

/**
 * POST /api/settings/record-progress
 * Record daily progress (called when marking problem complete)
 */
router.post('/record-progress', asyncHandler(async (req, res) => {
    const today = new Date().toISOString().split('T')[0];

    // Upsert daily progress
    db.prepare(`
        INSERT INTO daily_progress (date, problems_solved)
        VALUES (?, 1)
        ON CONFLICT(date) DO UPDATE SET problems_solved = problems_solved + 1
    `).run(today);

    const progress = db.prepare('SELECT * FROM daily_progress WHERE date = ?').get(today);
    res.json(progress);
}));

export default router;
