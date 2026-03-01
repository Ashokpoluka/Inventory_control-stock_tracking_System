import express from 'express';
import pool from '../db.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
    try {
        const query = `
            SELECT c1.*, c2.name as parent_name 
            FROM categories c1
            LEFT JOIN categories c2 ON c1.parent_id = c2.id
            ORDER BY c1.name ASC
        `;
        const [categories] = await pool.query(query);
        res.json(categories);
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.post('/', requireAuth, requireRole(['admin', 'manager']), async (req, res) => {
    const { name, parent_id } = req.body;

    try {
        const [result] = await pool.query(
            `INSERT INTO categories (name, parent_id) VALUES (?, ?)`,
            [name, parent_id || null]
        );
        res.status(201).json({ success: true, id: result.insertId, message: 'Category added successfully' });
    } catch (error) {
        console.error('Create category error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.put('/:id', requireAuth, requireRole(['admin', 'manager']), async (req, res) => {
    const { name, parent_id } = req.body;
    const { id } = req.params;

    // Prevent self-referencing
    if (parseInt(parent_id) === parseInt(id)) {
        return res.status(400).json({ success: false, message: 'Category cannot be its own parent' });
    }

    try {
        await pool.query(
            `UPDATE categories SET name = ?, parent_id = ? WHERE id = ?`,
            [name, parent_id || null, id]
        );
        res.json({ success: true, message: 'Category updated successfully' });
    } catch (error) {
        console.error('Update category error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.delete('/:id', requireAuth, requireRole(['admin']), async (req, res) => {
    const { id } = req.params;
    try {
        // Simple delete. In a real app, you might want to prevent deleting categories that have products, or cascade.
        await pool.query('DELETE FROM categories WHERE id = ?', [id]);
        res.json({ success: true, message: 'Category deleted successfully' });
    } catch (error) {
        console.error('Delete category error:', error);
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(400).json({ success: false, message: 'Cannot delete category that is in use by products or other categories' });
        }
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

export default router;
