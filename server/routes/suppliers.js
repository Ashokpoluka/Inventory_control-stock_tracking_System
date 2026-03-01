import express from 'express';
import pool from '../db.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
    try {
        const [suppliers] = await pool.query('SELECT * FROM suppliers ORDER BY name ASC');
        res.json(suppliers);
    } catch (error) {
        console.error('Get suppliers error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.post('/', requireAuth, requireRole(['admin', 'manager']), async (req, res) => {
    const { name, contact_email, phone, address } = req.body;

    try {
        const [result] = await pool.query(
            `INSERT INTO suppliers (name, contact_email, phone, address) VALUES (?, ?, ?, ?)`,
            [name, contact_email, phone, address]
        );
        res.status(201).json({ success: true, id: result.insertId, message: 'Supplier added successfully' });
    } catch (error) {
        console.error('Create supplier error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.put('/:id', requireAuth, requireRole(['admin', 'manager']), async (req, res) => {
    const { name, contact_email, phone, address } = req.body;
    const { id } = req.params;

    try {
        await pool.query(
            `UPDATE suppliers SET name = ?, contact_email = ?, phone = ?, address = ? WHERE id = ?`,
            [name, contact_email, phone, address, id]
        );
        res.json({ success: true, message: 'Supplier updated successfully' });
    } catch (error) {
        console.error('Update supplier error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.delete('/:id', requireAuth, requireRole(['admin']), async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM suppliers WHERE id = ?', [id]);
        res.json({ success: true, message: 'Supplier deleted successfully' });
    } catch (error) {
        console.error('Delete supplier error:', error);
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(400).json({ success: false, message: 'Cannot delete supplier that is in use by products' });
        }
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

export default router;
