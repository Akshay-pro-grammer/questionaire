import { Router } from 'express';
import db from '../db.js';

const router = Router();

/**
 * GET /api/playlists
 * List all playlists with statistics
 */
router.get('/', (req, res) => {
    try {
        const playlists = db.prepare(`
      SELECT 
        p.id,
        p.name,
        p.created_at,
        p.updated_at,
        COUNT(pr.id) as total_problems,
        SUM(CASE WHEN pr.completed = 1 THEN 1 ELSE 0 END) as completed_count
      FROM playlists p
      LEFT JOIN problems pr ON p.id = pr.playlist_id
      GROUP BY p.id
      ORDER BY p.updated_at DESC
    `).all();

        const result = playlists.map(p => ({
            ...p,
            total_problems: p.total_problems || 0,
            completed_count: p.completed_count || 0,
            completion_percentage: p.total_problems > 0
                ? Math.round((p.completed_count / p.total_problems) * 100)
                : 0
        }));

        res.json(result);
    } catch (error) {
        console.error('Error fetching playlists:', error);
        res.status(500).json({ error: 'Failed to fetch playlists' });
    }
});

/**
 * GET /api/playlists/:id
 * Get a single playlist with its problems
 */
router.get('/:id', (req, res) => {
    try {
        const playlist = db.prepare(`
      SELECT 
        p.id,
        p.name,
        p.created_at,
        p.updated_at,
        COUNT(pr.id) as total_problems,
        SUM(CASE WHEN pr.completed = 1 THEN 1 ELSE 0 END) as completed_count
      FROM playlists p
      LEFT JOIN problems pr ON p.id = pr.playlist_id
      WHERE p.id = ?
      GROUP BY p.id
    `).get(req.params.id);

        if (!playlist) {
            return res.status(404).json({ error: 'Playlist not found' });
        }

        playlist.total_problems = playlist.total_problems || 0;
        playlist.completed_count = playlist.completed_count || 0;
        playlist.completion_percentage = playlist.total_problems > 0
            ? Math.round((playlist.completed_count / playlist.total_problems) * 100)
            : 0;

        // Fetch topics
        const topics = db.prepare('SELECT * FROM topics WHERE playlist_id = ? ORDER BY created_at ASC').all(req.params.id);
        playlist.topics = topics;

        res.json(playlist);
    } catch (error) {
        console.error('Error fetching playlist:', error);
        res.status(500).json({ error: 'Failed to fetch playlist' });
    }
});

/**
 * POST /api/playlists
 * Create a new playlist
 */
router.post('/', (req, res) => {
    const { name } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Playlist name is required' });
    }

    try {
        const result = db.prepare('INSERT INTO playlists (name) VALUES (?)').run(name.trim());
        const playlist = db.prepare('SELECT * FROM playlists WHERE id = ?').get(result.lastInsertRowid);

        res.status(201).json({
            ...playlist,
            total_problems: 0,
            completed_count: 0,
            completion_percentage: 0
        });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({ error: 'A playlist with this name already exists' });
        }
        console.error('Error creating playlist:', error);
        res.status(500).json({ error: 'Failed to create playlist' });
    }
});

/**
 * PUT /api/playlists/:id
 * Rename a playlist
 */
router.put('/:id', (req, res) => {
    const { name } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Playlist name is required' });
    }

    try {
        const existing = db.prepare('SELECT id FROM playlists WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Playlist not found' });
        }

        db.prepare('UPDATE playlists SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(name.trim(), req.params.id);

        const playlist = db.prepare(`
      SELECT 
        p.id,
        p.name,
        p.created_at,
        p.updated_at,
        COUNT(pr.id) as total_problems,
        SUM(CASE WHEN pr.completed = 1 THEN 1 ELSE 0 END) as completed_count
      FROM playlists p
      LEFT JOIN problems pr ON p.id = pr.playlist_id
      WHERE p.id = ?
      GROUP BY p.id
    `).get(req.params.id);

        playlist.completion_percentage = playlist.total_problems > 0
            ? Math.round((playlist.completed_count / playlist.total_problems) * 100)
            : 0;

        res.json(playlist);
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({ error: 'A playlist with this name already exists' });
        }
        console.error('Error updating playlist:', error);
        res.status(500).json({ error: 'Failed to update playlist' });
    }
});

/**
 * DELETE /api/playlists/:id
 * Delete a playlist and all its problems
 */
router.delete('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT id FROM playlists WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Playlist not found' });
        }

        db.prepare('DELETE FROM playlists WHERE id = ?').run(req.params.id);
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting playlist:', error);
        res.status(500).json({ error: 'Failed to delete playlist' });
    }
});

export default router;
