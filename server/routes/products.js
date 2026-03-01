import express from 'express';
import pool from '../db.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
    try {
        const query = `
            SELECT p.*, c.name as category_name, s.name as supplier_name 
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            ORDER BY p.name ASC
        `;
        const [products] = await pool.query(query);
        res.json(products);
    } catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.post('/', requireAuth, requireRole(['admin', 'manager']), async (req, res) => {
    const { name, sku, category_id, supplier_id, cost_price, selling_price, current_stock, reorder_level } = req.body;

    try {
        const [result] = await pool.query(
            `INSERT INTO products (name, sku, category_id, supplier_id, cost_price, selling_price, current_stock, reorder_level)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [name, sku, category_id, supplier_id, cost_price, selling_price, current_stock || 0, reorder_level || 10]
        );
        res.status(201).json({ success: true, id: result.insertId, message: 'Product added successfully' });
    } catch (error) {
        console.error('Create product error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'SKU already exists' });
        }
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.put('/:id', requireAuth, requireRole(['admin', 'manager']), async (req, res) => {
    const { name, sku, category_id, supplier_id, cost_price, selling_price, reorder_level } = req.body;
    const { id } = req.params;

    try {
        await pool.query(
            `UPDATE products SET name = ?, sku = ?, category_id = ?, supplier_id = ?, cost_price = ?, selling_price = ?, reorder_level = ? WHERE id = ?`,
            [name, sku, category_id, supplier_id, cost_price, selling_price, reorder_level, id]
        );
        res.json({ success: true, message: 'Product updated successfully' });
    } catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.delete('/:id', requireAuth, requireRole(['admin']), async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM products WHERE id = ?', [id]);
        res.json({ success: true, message: 'Product deleted successfully' });
    } catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

export default router;
