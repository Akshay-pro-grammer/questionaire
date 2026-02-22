import { Router } from 'express';
import db from '../db.js';
import { parseUrl, isValidUrl } from '../services/parsers/index.js';
import { asyncHandler, NotFoundError } from '../middleware/errorHandler.js';
import { validateRequired, validateUrl, validateId, validateDifficulty } from '../middleware/validation.js';

const router = Router();

/**
 * GET /api/playlists/:playlistId/problems
 * Get all problems in a playlist with optional filtering/sorting
 */
router.get('/playlists/:playlistId/problems', asyncHandler(async (req, res) => {
    const playlistId = validateId(req.params.playlistId, 'playlist ID');

    const playlist = db.prepare('SELECT id FROM playlists WHERE id = ?').get(playlistId);
    if (!playlist) {
        throw new NotFoundError('Playlist');
    }

    // Query params for filtering
    const { platform, difficulty, completed, search, tag, sort = 'created_desc' } = req.query;

    let query = `
        SELECT DISTINCT p.*, GROUP_CONCAT(t.name) as tag_names
        FROM problems p
        LEFT JOIN problem_tags pt ON p.id = pt.problem_id
        LEFT JOIN tags t ON pt.tag_id = t.id
        WHERE p.playlist_id = ?
    `;
    const params = [playlistId];

    // Apply filters
    if (platform) {
        query += ` AND p.platform = ?`;
        params.push(platform);
    }

    if (difficulty) {
        query += ` AND p.difficulty = ?`;
        params.push(difficulty);
    }

    if (completed !== undefined) {
        query += ` AND p.completed = ?`;
        params.push(completed === 'true' || completed === '1' ? 1 : 0);
    }

    if (search) {
        query += ` AND (p.title LIKE ? OR p.url LIKE ?)`;
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm);
    }

    if (tag) {
        query += ` AND t.name = ?`;
        params.push(tag);
    }

    query += ` GROUP BY p.id`;

    // Apply sorting
    const sortOptions = {
        'created_desc': 'p.created_at DESC',
        'created_asc': 'p.created_at ASC',
        'difficulty_asc': `CASE p.difficulty WHEN 'Easy' THEN 1 WHEN 'Medium' THEN 2 WHEN 'Hard' THEN 3 ELSE 4 END ASC`,
        'difficulty_desc': `CASE p.difficulty WHEN 'Hard' THEN 1 WHEN 'Medium' THEN 2 WHEN 'Easy' THEN 3 ELSE 4 END ASC`,
        'unsolved_first': 'p.completed ASC, p.created_at DESC',
        'title_asc': 'p.title ASC',
    };

    query += ` ORDER BY ${sortOptions[sort] || sortOptions['created_desc']}`;

    const problems = db.prepare(query).all(...params);

    // Parse tag_names into array
    const result = problems.map(p => ({
        ...p,
        tags: p.tag_names ? p.tag_names.split(',') : [],
        tag_names: undefined,
    }));

    res.json(result);
}));

/**
 * POST /api/playlists/:playlistId/problems
 * Add a problem to a playlist
 */
router.post('/playlists/:playlistId/problems', asyncHandler(async (req, res) => {
    const playlistId = validateId(req.params.playlistId, 'playlist ID');
    const { url, title, difficulty, platform, problemNumber, topicId } = req.body;

    const validatedUrl = validateUrl(url, 'Problem URL');

    const playlist = db.prepare('SELECT id FROM playlists WHERE id = ?').get(playlistId);
    if (!playlist) {
        throw new NotFoundError('Playlist');
    }

    // Try to parse URL automatically
    let metadata = parseUrl(validatedUrl);

    // If parsing failed or manual override provided, use provided values
    if (!metadata) {
        if (!title || !title.trim()) {
            return res.status(400).json({
                error: 'Could not extract metadata from URL. Please provide title manually.',
                requiresManual: true
            });
        }
        metadata = {
            url: validatedUrl,
            title: title.trim(),
            platform: platform || 'Other',
            difficulty: validateDifficulty(difficulty),
            problemNumber: problemNumber || null,
            contestName: null,
        };
    } else {
        // Allow manual overrides
        if (title) metadata.title = title.trim();
        if (difficulty) metadata.difficulty = validateDifficulty(difficulty);
        if (platform) metadata.platform = platform;
        if (problemNumber) metadata.problemNumber = problemNumber;
    }

    const result = db.prepare(`
        INSERT INTO problems (playlist_id, url, title, platform, difficulty, problem_number, contest_name, topic_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        playlistId,
        metadata.url,
        metadata.title,
        metadata.platform,
        metadata.difficulty,
        metadata.problemNumber,
        metadata.contestName,
        topicId || null
    );

    // Update playlist timestamp
    db.prepare('UPDATE playlists SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(playlistId);

    const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(problem);
}));

/**
 * POST /api/playlists/:playlistId/problems/batch
 * Add multiple problems to a playlist at once
 */
router.post('/playlists/:playlistId/problems/batch', asyncHandler(async (req, res) => {
    const playlistId = validateId(req.params.playlistId, 'playlist ID');
    const { urls, difficulty } = req.body;

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: 'URLs array is required' });
    }

    const playlist = db.prepare('SELECT id FROM playlists WHERE id = ?').get(playlistId);
    if (!playlist) {
        throw new NotFoundError('Playlist');
    }

    const results = {
        added: [],
        skipped: [],
        failed: []
    };

    const insertStmt = db.prepare(`
        INSERT INTO problems (playlist_id, url, title, platform, difficulty, problem_number, contest_name)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const url of urls) {
        const trimmedUrl = url.trim();
        if (!trimmedUrl) continue;

        if (!isValidUrl(trimmedUrl)) {
            results.failed.push({ url: trimmedUrl, error: 'Invalid URL format' });
            continue;
        }

        // Try to parse URL
        let metadata = parseUrl(trimmedUrl);
        if (!metadata) {
            // Extract title from URL path as fallback
            try {
                const urlObj = new URL(trimmedUrl);
                const pathParts = urlObj.pathname.split('/').filter(Boolean);
                const slug = pathParts[pathParts.length - 1] || pathParts[pathParts.length - 2] || 'Unknown';
                metadata = {
                    url: trimmedUrl,
                    title: slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
                    platform: 'Other',
                    difficulty: difficulty || null,
                    problemNumber: null,
                    contestName: null,
                };
            } catch {
                results.failed.push({ url: trimmedUrl, error: 'Could not parse URL' });
                continue;
            }
        }

        // Apply batch difficulty if provided
        if (difficulty && !metadata.difficulty) {
            metadata.difficulty = difficulty;
        }

        try {
            const result = insertStmt.run(
                playlistId,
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
                results.skipped.push({ url: trimmedUrl, error: 'Already exists in playlist' });
            } else {
                results.failed.push({ url: trimmedUrl, error: 'Database error' });
            }
        }
    }

    // Update playlist timestamp if any problems were added
    if (results.added.length > 0) {
        db.prepare('UPDATE playlists SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(playlistId);
    }

    res.status(201).json(results);
}));

/**
 * PATCH /api/problems/:id/complete
 * Toggle problem completion status
 */
router.patch('/problems/:id/complete', asyncHandler(async (req, res) => {
    const problemId = validateId(req.params.id, 'problem ID');

    const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(problemId);
    if (!problem) {
        throw new NotFoundError('Problem');
    }

    const newStatus = problem.completed ? 0 : 1;
    const completedAt = newStatus ? new Date().toISOString() : null;

    db.prepare('UPDATE problems SET completed = ?, completed_at = ? WHERE id = ?')
        .run(newStatus, completedAt, problemId);

    // Update playlist timestamp
    db.prepare('UPDATE playlists SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(problem.playlist_id);

    // Record daily progress if marking as complete
    if (newStatus) {
        const today = new Date().toISOString().split('T')[0];
        db.prepare(`
            INSERT INTO daily_progress (date, problems_solved)
            VALUES (?, 1)
            ON CONFLICT(date) DO UPDATE SET problems_solved = problems_solved + 1
        `).run(today);
    }

    const updated = db.prepare('SELECT * FROM problems WHERE id = ?').get(problemId);
    res.json(updated);
}));

/**
 * PATCH /api/problems/:id/notes
 * Update problem notes
 */
router.patch('/problems/:id/notes', asyncHandler(async (req, res) => {
    const problemId = validateId(req.params.id, 'problem ID');
    const { notes } = req.body;

    const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(problemId);
    if (!problem) {
        throw new NotFoundError('Problem');
    }

    db.prepare('UPDATE problems SET notes = ? WHERE id = ?').run(notes || null, problemId);

    const updated = db.prepare('SELECT * FROM problems WHERE id = ?').get(problemId);
    res.json(updated);
}));

/**
 * PATCH /api/problems/:id
 * Update problem details
 */
router.patch('/problems/:id', asyncHandler(async (req, res) => {
    const problemId = validateId(req.params.id, 'problem ID');
    const { title, difficulty, platform, notes, topicId } = req.body;

    const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(problemId);
    if (!problem) {
        throw new NotFoundError('Problem');
    }

    const updates = [];
    const params = [];

    if (title !== undefined) {
        updates.push('title = ?');
        params.push(title);
    }
    if (difficulty !== undefined) {
        updates.push('difficulty = ?');
        params.push(validateDifficulty(difficulty));
    }
    if (platform !== undefined) {
        updates.push('platform = ?');
        params.push(platform);
    }
    if (notes !== undefined) {
        updates.push('notes = ?');
        params.push(notes);
    }
    if (topicId !== undefined) {
        updates.push('topic_id = ?');
        params.push(topicId);
    }

    if (updates.length > 0) {
        params.push(problemId);
        db.prepare(`UPDATE problems SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    }

    const updated = db.prepare('SELECT * FROM problems WHERE id = ?').get(problemId);
    res.json(updated);
}));

/**
 * DELETE /api/problems/:id
 * Remove a problem
 */
router.delete('/problems/:id', asyncHandler(async (req, res) => {
    const problemId = validateId(req.params.id, 'problem ID');

    const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(problemId);
    if (!problem) {
        throw new NotFoundError('Problem');
    }

    db.prepare('DELETE FROM problems WHERE id = ?').run(problemId);

    // Update playlist timestamp
    db.prepare('UPDATE playlists SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(problem.playlist_id);

    res.status(204).send();
}));

/**
 * POST /api/parse-url
 * Parse a URL and return metadata (for preview)
 */
router.post('/parse-url', asyncHandler(async (req, res) => {
    const { url } = req.body;

    if (!url || !isValidUrl(url)) {
        return res.status(400).json({ error: 'Invalid URL' });
    }

    const metadata = parseUrl(url);
    if (metadata) {
        res.json({ success: true, metadata });
    } else {
        res.json({ success: false, message: 'Could not parse URL automatically' });
    }
}));

export default router;
