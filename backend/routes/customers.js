const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all customers
router.get('/', (req, res) => {
    const query = 'SELECT * FROM Customers';
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// Get customer by ID
router.get('/:id', (req, res) => {
    const query = 'SELECT * FROM Customers WHERE customer_id = ?';
    db.query(query, [req.params.id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (results.length === 0) {
            return res.status(404).json({ message: 'Customer not found' });
        }
        res.json(results[0]);
    });
});

// Create a customer (or get existing by email/phone)
router.post('/', (req, res) => {
    const { name, phone, email_id } = req.body;
    // Check if customer already exists by email or phone
    const checkQuery = 'SELECT * FROM Customers WHERE email_id = ? OR phone = ?';
    db.query(checkQuery, [email_id, phone], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (results.length > 0) {
            // Customer exists, return their info
            return res.json({ customer: results[0], exists: true });
        }
        // Create new customer
        const insertQuery = 'INSERT INTO Customers (name, phone, email_id) VALUES (?, ?, ?)';
        db.query(insertQuery, [name, phone, email_id], (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ 
                customer: { 
                    customer_id: result.insertId, 
                    name, phone, email_id 
                }, 
                exists: false 
            });
        });
    });
});

module.exports = router;
