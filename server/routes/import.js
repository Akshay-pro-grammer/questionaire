/**
 * Import/Export Routes
 * Handle data import from text/CSV and database backup
 */

import { Router } from 'express';
import db from '../db.js';
import { asyncHandler, BadRequestError, NotFoundError } from '../middleware/errorHandler.js';
import { parseUrl, isValidUrl } from '../services/parsers/index.js';
import { validateRequired, validateId } from '../middleware/validation.js';

const router = Router();

/**
 * POST /api/import/text
 * Import problems from plain text (one URL per line)
 */
router.post('/text', asyncHandler(async (req, res) => {
    const { text, playlistId, difficulty } = req.body;

    const plId = validateId(playlistId, 'playlist ID');
    const content = validateRequired(text, 'text');

    // Verify playlist exists
    const playlist = db.prepare('SELECT id FROM playlists WHERE id = ?').get(plId);
    if (!playlist) {
        throw new NotFoundError('Playlist');
    }

    // Parse URLs from text
    const lines = content.split('\n').map(l => l.trim()).filter(Boolean);

    const results = {
        added: [],
        skipped: [],
        failed: [],
    };

    const insertStmt = db.prepare(`
        INSERT INTO problems (playlist_id, url, title, platform, difficulty, problem_number, contest_name)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const line of lines) {
        // Try to extract URL from line (handle various formats)
        const urlMatch = line.match(/https?:\/\/[^\s]+/);
        if (!urlMatch) {
            results.failed.push({ line, error: 'No valid URL found' });
            continue;
        }

        const url = urlMatch[0];

        if (!isValidUrl(url)) {
            results.failed.push({ url, error: 'Invalid URL format' });
            continue;
        }

        let metadata = parseUrl(url);

        if (!metadata) {
            // Fallback: extract title from URL path
            try {
                const urlObj = new URL(url);
                const pathParts = urlObj.pathname.split('/').filter(Boolean);
                const slug = pathParts[pathParts.length - 1] || 'Unknown';
                metadata = {
                    url,
                    title: slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
                    platform: 'Other',
                    difficulty: difficulty || null,
                    problemNumber: null,
                    contestName: null,
                };
            } catch {
                results.failed.push({ url, error: 'Could not parse URL' });
                continue;
            }
        }

        // Apply default difficulty if provided
        if (difficulty && !metadata.difficulty) {
            metadata.difficulty = difficulty;
        }

        try {
            const result = insertStmt.run(
                plId,
                metadata.url,
                metadata.title,
                metadata.platform,
                metadata.difficulty,
                metadata.problemNumber,
                metadata.contestName
            );
            const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(result.lastInsertRowid);
            results.added.push(problem);
        } catch (error) {
            if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                results.skipped.push({ url, error: 'Already exists' });
            } else {
                results.failed.push({ url, error: 'Database error' });
            }
        }
    }

    // Update playlist timestamp
    if (results.added.length > 0) {
        db.prepare('UPDATE playlists SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(plId);
    }

    res.json({
        summary: {
            total: lines.length,
            added: results.added.length,
            skipped: results.skipped.length,
            failed: results.failed.length,
        },
        ...results,
    });
}));

/**
 * POST /api/import/csv
 * Import problems from CSV
 * Expected columns: url, title (optional), difficulty (optional), tags (optional, comma-separated)
 */
router.post('/csv', asyncHandler(async (req, res) => {
    const { csv, playlistId, hasHeader = true } = req.body;

    const plId = validateId(playlistId, 'playlist ID');
    const content = validateRequired(csv, 'csv');

    const playlist = db.prepare('SELECT id FROM playlists WHERE id = ?').get(plId);
    if (!playlist) {
        throw new NotFoundError('Playlist');
    }

    const lines = content.split('\n').map(l => l.trim()).filter(Boolean);

    // Skip header if present
    const dataLines = hasHeader ? lines.slice(1) : lines;

    const results = {
        added: [],
        skipped: [],
        failed: [],
    };

    const insertStmt = db.prepare(`
        INSERT INTO problems (playlist_id, url, title, platform, difficulty, problem_number, contest_name)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const line of dataLines) {
        // Simple CSV parsing (handles basic cases)
        const columns = parseCSVLine(line);

        if (columns.length === 0) continue;

        const [url, customTitle, customDifficulty] = columns;

        if (!url || !isValidUrl(url)) {
            results.failed.push({ line, error: 'Invalid or missing URL' });
            continue;
        }

        let metadata = parseUrl(url);

        if (!metadata) {
            metadata = {
                url,
                title: customTitle || 'Unknown',
                platform: 'Other',
                difficulty: customDifficulty || null,
                problemNumber: null,
                contestName: null,
            };
        } else {
            // Apply custom overrides
            if (customTitle) metadata.title = customTitle;
            if (customDifficulty) metadata.difficulty = customDifficulty;
        }

        try {
            const result = insertStmt.run(
                plId,
                metadata.url,
                metadata.title,
                metadata.platform,
                metadata.difficulty,
                metadata.problemNumber,
                metadata.contestName
            );
            const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(result.lastInsertRowid);
            results.added.push(problem);
        } catch (error) {
            if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                results.skipped.push({ url, error: 'Already exists' });
            } else {
                results.failed.push({ url, error: 'Database error' });
            }
        }
    }

    if (results.added.length > 0) {
        db.prepare('UPDATE playlists SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(plId);
    }

    res.json({
        summary: {
            total: dataLines.length,
            added: results.added.length,
            skipped: results.skipped.length,
            failed: results.failed.length,
        },
        ...results,
    });
}));

/**
 * GET /api/export/backup
 * Export complete database as JSON
 */
router.get('/backup', asyncHandler(async (req, res) => {
    const playlists = db.prepare('SELECT * FROM playlists ORDER BY id').all();
    const problems = db.prepare('SELECT * FROM problems ORDER BY id').all();
    const tags = db.prepare('SELECT * FROM tags ORDER BY id').all();
    const problemTags = db.prepare('SELECT * FROM problem_tags').all();
    const settings = db.prepare('SELECT * FROM user_settings WHERE id = 1').get();
    const dailyProgress = db.prepare('SELECT * FROM daily_progress ORDER BY date DESC LIMIT 365').all();

    const backup = {
        version: 1,
        exportedAt: new Date().toISOString(),
        data: {
            playlists,
            problems,
            tags,
            problemTags,
            settings,
            dailyProgress,
        },
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=playlist-backup-${new Date().toISOString().split('T')[0]}.json`);
    res.json(backup);
}));

/**
 * POST /api/import/backup
 * Restore from JSON backup
 */
router.post('/backup', asyncHandler(async (req, res) => {
    const { backup, mergeMode = 'skip' } = req.body;

    if (!backup || !backup.data) {
        throw new BadRequestError('Invalid backup format');
    }

    const { playlists, problems, tags, problemTags } = backup.data;

    const results = {
        playlists: { added: 0, skipped: 0 },
        problems: { added: 0, skipped: 0 },
        tags: { added: 0, skipped: 0 },
    };

    // ID mappings for foreign key resolution
    const playlistIdMap = new Map();
    const tagIdMap = new Map();

    // Import playlists
    if (playlists) {
        for (const pl of playlists) {
            try {
                const result = db.prepare('INSERT INTO playlists (name) VALUES (?)')
                    .run(pl.name);
                playlistIdMap.set(pl.id, result.lastInsertRowid);
                results.playlists.added++;
            } catch (error) {
                if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                    const existing = db.prepare('SELECT id FROM playlists WHERE name = ?').get(pl.name);
                    playlistIdMap.set(pl.id, existing.id);
                    results.playlists.skipped++;
                }
            }
        }
    }

    // Import tags
    if (tags) {
        for (const tag of tags) {
            try {
                const result = db.prepare('INSERT INTO tags (name, color) VALUES (?, ?)')
                    .run(tag.name, tag.color);
                tagIdMap.set(tag.id, result.lastInsertRowid);
                results.tags.added++;
            } catch (error) {
                if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                    const existing = db.prepare('SELECT id FROM tags WHERE name = ?').get(tag.name);
                    tagIdMap.set(tag.id, existing.id);
                    results.tags.skipped++;
                }
            }
        }
    }

    // Import problems
    if (problems) {
        const insertStmt = db.prepare(`
            INSERT INTO problems (playlist_id, url, title, platform, difficulty, problem_number, completed, notes, contest_name)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        for (const prob of problems) {
            const newPlaylistId = playlistIdMap.get(prob.playlist_id);
            if (!newPlaylistId) continue;

            try {
                insertStmt.run(
                    newPlaylistId,
                    prob.url,
                    prob.title,
                    prob.platform,
                    prob.difficulty,
                    prob.problem_number,
                    prob.completed,
                    prob.notes,
                    prob.contest_name
                );
                results.problems.added++;
            } catch (error) {
                if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                    results.problems.skipped++;
                }
            }
        }
    }

    res.json({
        message: 'Backup restored',
        results,
    });
}));

/**
 * Simple CSV line parser
 */
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }

    result.push(current.trim());
    return result;
}

export default router;
