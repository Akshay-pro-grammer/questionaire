/**
 * Tags Routes
 * Manage tags and problem-tag relationships
 */

import { Router } from 'express';
import db from '../db.js';
import { asyncHandler, NotFoundError, ConflictError } from '../middleware/errorHandler.js';
import { validateRequired, validateId, validateMaxLength } from '../middleware/validation.js';

const router = Router();

// Default tag colors
const TAG_COLORS = [
    '#6366f1', // indigo
    '#8b5cf6', // violet
    '#ec4899', // pink
    '#f59e0b', // amber
    '#22c55e', // green
    '#06b6d4', // cyan
    '#f97316', // orange
    '#ef4444', // red
];

/**
 * GET /api/tags
 * List all tags with usage counts
 */
router.get('/', asyncHandler(async (req, res) => {
    const tags = db.prepare(`
        SELECT 
            t.id,
            t.name,
            t.color,
            t.created_at,
            COUNT(pt.problem_id) as usage_count
        FROM tags t
        LEFT JOIN problem_tags pt ON t.id = pt.tag_id
        GROUP BY t.id
        ORDER BY usage_count DESC, t.name ASC
    `).all();

    res.json(tags);
}));

/**
 * POST /api/tags
 * Create a new tag
 */
router.post('/', asyncHandler(async (req, res) => {
    const name = validateRequired(req.body.name, 'name');
    validateMaxLength(name, 50, 'name');

    const color = req.body.color || TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)];

    try {
        const result = db.prepare('INSERT INTO tags (name, color) VALUES (?, ?)')
            .run(name, color);

        const tag = db.prepare('SELECT * FROM tags WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(tag);
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            throw new ConflictError('A tag with this name already exists');
        }
        throw error;
    }
}));

/**
 * PUT /api/tags/:id
 * Update a tag
 */
router.put('/:id', asyncHandler(async (req, res) => {
    const id = validateId(req.params.id, 'tag ID');

    const existing = db.prepare('SELECT id FROM tags WHERE id = ?').get(id);
    if (!existing) {
        throw new NotFoundError('Tag');
    }

    const name = req.body.name ? validateMaxLength(req.body.name.trim(), 50, 'name') : null;
    const color = req.body.color || null;

    if (name) {
        db.prepare('UPDATE tags SET name = ? WHERE id = ?').run(name, id);
    }
    if (color) {
        db.prepare('UPDATE tags SET color = ? WHERE id = ?').run(color, id);
    }

    const tag = db.prepare('SELECT * FROM tags WHERE id = ?').get(id);
    res.json(tag);
}));

/**
 * DELETE /api/tags/:id
 * Delete a tag
 */
router.delete('/:id', asyncHandler(async (req, res) => {
    const id = validateId(req.params.id, 'tag ID');

    const existing = db.prepare('SELECT id FROM tags WHERE id = ?').get(id);
    if (!existing) {
        throw new NotFoundError('Tag');
    }

    db.prepare('DELETE FROM tags WHERE id = ?').run(id);
    res.status(204).send();
}));

/**
 * GET /api/problems/:id/tags
 * Get tags for a problem
 */
router.get('/problems/:id', asyncHandler(async (req, res) => {
    const problemId = validateId(req.params.id, 'problem ID');

    const tags = db.prepare(`
        SELECT t.id, t.name, t.color
        FROM tags t
        JOIN problem_tags pt ON t.id = pt.tag_id
        WHERE pt.problem_id = ?
        ORDER BY t.name
    `).all(problemId);

    res.json(tags);
}));

/**
 * POST /api/problems/:id/tags
 * Add tags to a problem
 */
router.post('/problems/:id', asyncHandler(async (req, res) => {
    const problemId = validateId(req.params.id, 'problem ID');
    const { tagIds } = req.body;

    if (!Array.isArray(tagIds) || tagIds.length === 0) {
        throw new Error('tagIds array is required');
    }

    const problem = db.prepare('SELECT id FROM problems WHERE id = ?').get(problemId);
    if (!problem) {
        throw new NotFoundError('Problem');
    }

    const insertStmt = db.prepare('INSERT OR IGNORE INTO problem_tags (problem_id, tag_id) VALUES (?, ?)');

    for (const tagId of tagIds) {
        insertStmt.run(problemId, tagId);
    }

    // Return updated tags
    const tags = db.prepare(`
        SELECT t.id, t.name, t.color
        FROM tags t
        JOIN problem_tags pt ON t.id = pt.tag_id
        WHERE pt.problem_id = ?
        ORDER BY t.name
    `).all(problemId);

    res.json(tags);
}));

/**
 * DELETE /api/problems/:problemId/tags/:tagId
 * Remove a tag from a problem
 */
router.delete('/problems/:problemId/tags/:tagId', asyncHandler(async (req, res) => {
    const problemId = validateId(req.params.problemId, 'problem ID');
    const tagId = validateId(req.params.tagId, 'tag ID');

    db.prepare('DELETE FROM problem_tags WHERE problem_id = ? AND tag_id = ?')
        .run(problemId, tagId);

    res.status(204).send();
}));

export default router;
