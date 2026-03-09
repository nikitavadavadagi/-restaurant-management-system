// payments.js

const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Process payment
// payments.js
router.post('/', (req, res) => {
    const { amount, payment_method, order_id } = req.body;
    const query = 'INSERT INTO Payments (amount, payment_method, order_id, status) VALUES (?, ?, ?, "completed")';
    db.query(query, [amount, payment_method, order_id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        // Update order status to "preparing"
        const updateOrderQuery = 'UPDATE Orders SET status = "preparing" WHERE order_id = ?';
        db.query(updateOrderQuery, [order_id], (err, updateResult) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, paymentId: result.insertId, message: 'Payment processed successfully' });
        });
    });
});


// Get all payments
router.get('/', (req, res) => {
    const query = `
        SELECT p.*, o.order_id, o.total_amount as order_total
        FROM Payments p
        JOIN Orders o ON p.order_id = o.order_id
        ORDER BY p.payment_time DESC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// delete payment
router.delete('/:id', (req, res) => {
  const query = 'DELETE FROM Payments WHERE payment_id = ?';
  db.query(query, [req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Payment not found' });
    res.json({ success: true, message: 'Payment deleted successfully' });
  });
});

module.exports = router;
