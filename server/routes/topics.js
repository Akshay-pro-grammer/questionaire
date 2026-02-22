import { Router } from 'express';
import db from '../db.js';

const router = Router();

/**
 * POST /api/topics
 * Create a new topic in a playlist
 */
router.post('/', (req, res) => {
    const { playlist_id, name } = req.body;

    if (!playlist_id || !name || !name.trim()) {
        return res.status(400).json({ error: 'Playlist ID and name are required' });
    }

    try {
        const result = db.prepare('INSERT INTO topics (playlist_id, name) VALUES (?, ?)').run(playlist_id, name.trim());
        const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(topic);
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({ error: 'Topic already exists in this playlist' });
        }
        console.error('Error creating topic:', error);
        res.status(500).json({ error: 'Failed to create topic' });
    }
});

/**
 * PUT /api/topics/:id
 * Rename a topic
 */
router.put('/:id', (req, res) => {
    const { name } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Name is required' });
    }

    try {
        const existing = db.prepare('SELECT id FROM topics WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Topic not found' });
        }

        db.prepare('UPDATE topics SET name = ? WHERE id = ?').run(name.trim(), req.params.id);
        const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(req.params.id);
        res.json(topic);
    } catch (error) {
        console.error('Error updating topic:', error);
        res.status(500).json({ error: 'Failed to update topic' });
    }
});

/**
 * DELETE /api/topics/:id
 * Delete a topic (problems will be unassigned due to ON DELETE SET NULL)
 */
router.delete('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT id FROM topics WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Topic not found' });
        }

        db.prepare('DELETE FROM topics WHERE id = ?').run(req.params.id);
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting topic:', error);
        res.status(500).json({ error: 'Failed to delete topic' });
    }
});

export default router;
