import express from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/summary', requireAuth, async (req, res) => {
    try {
        const [productCount] = await pool.query('SELECT COUNT(*) as count FROM products');
        const [categoryCount] = await pool.query('SELECT COUNT(*) as count FROM categories');
        const [supplierCount] = await pool.query('SELECT COUNT(*) as count FROM suppliers');

        // Inventory Value
        const [inventoryValueResult] = await pool.query('SELECT SUM(current_stock * cost_price) as total FROM products');

        // Low Stock Count
        const [lowStockCountResult] = await pool.query('SELECT COUNT(*) as count FROM products WHERE current_stock <= reorder_level');

        res.json({
            totalProducts: productCount[0].count,
            totalCategories: categoryCount[0].count,
            totalSuppliers: supplierCount[0].count,
            inventoryValue: inventoryValueResult[0].total || 0,
            lowStockCount: lowStockCountResult[0].count
        });
    } catch (error) {
        console.error('Report summary error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.get('/low-stock', requireAuth, async (req, res) => {
    try {
        const query = `
            SELECT id, name, sku, current_stock, reorder_level 
            FROM products 
            WHERE current_stock <= reorder_level
            ORDER BY current_stock ASC
        `;
        const [lowStockProducts] = await pool.query(query);
        res.json(lowStockProducts);
    } catch (error) {
        console.error('Low stock report error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.get('/movements', requireAuth, async (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    try {
        const query = `
            SELECT sm.*, p.name as product_name
            FROM stock_movements sm
            JOIN products p ON sm.product_id = p.id
            ORDER BY sm.movement_date DESC
            LIMIT ?
        `;
        const [movements] = await pool.query(query, [limit]);
        res.json(movements);
    } catch (error) {
        console.error('Stock movements report error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

export default router;
