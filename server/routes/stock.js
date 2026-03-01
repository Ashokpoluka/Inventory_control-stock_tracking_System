import express from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/move', requireAuth, async (req, res) => {
    const { product_id, movement_type, quantity, note } = req.body;

    // Validate inputs
    if (!product_id || !movement_type || !quantity || quantity <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid input data' });
    }

    if (!['IN', 'OUT', 'ADJUSTMENT'].includes(movement_type)) {
        return res.status(400).json({ success: false, message: 'Invalid movement type' });
    }

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // Lock the row for update to prevent race conditions
        const [[product]] = await connection.query(
            'SELECT current_stock, selling_price FROM products WHERE id = ? FOR UPDATE',
            [product_id]
        );

        if (!product) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        if (movement_type === 'OUT' && product.current_stock < quantity) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'Not enough stock. Current stock: ' + product.current_stock });
        }

        let newStock = product.current_stock;
        if (movement_type === 'IN') {
            newStock += quantity;
        } else if (movement_type === 'OUT') {
            newStock -= quantity;
        } else if (movement_type === 'ADJUSTMENT') {
            // Assume adjustment sets the absolute stock value, or adjusts by the signed quantity.
            // Based on earlier logic we'll assume it's like a stock in/out but classified differently
            // Let's treat it as a direct set if needed, or simply let frontend handle the diff.
            // For simplicity, let's treat it as adding the delta.
            newStock += quantity; // Note: Frontend should explicitly send negative values for negative adjustments if needed, or we redefine adjustment. Let's stick to IN/OUT mainly.
        }

        // 1. Update product stock
        await connection.query(
            'UPDATE products SET current_stock = ? WHERE id = ?',
            [newStock, product_id]
        );

        // 2. Insert into stock_movements
        await connection.query(
            `INSERT INTO stock_movements (product_id, movement_type, quantity, reference_note) 
             VALUES (?, ?, ?, ?)`,
            [product_id, movement_type, quantity, note]
        );

        // 3. If OUT, record in sales (assuming OUT means sale for this basic scope, otherwise we'd need a separate sales route)
        if (movement_type === 'OUT') {
            const total_amount = product.selling_price * quantity;
            await connection.query(
                `INSERT INTO sales (product_id, quantity, total_amount) 
                 VALUES (?, ?, ?)`,
                [product_id, quantity, total_amount]
            );
        }

        await connection.commit();
        res.json({ success: true, message: 'Stock updated successfully', newStock });

    } catch (error) {
        await connection.rollback();
        console.error('Stock movement error:', error);
        res.status(500).json({ success: false, message: 'Server error during stock movement' });
    } finally {
        connection.release();
    }
});

export default router;
