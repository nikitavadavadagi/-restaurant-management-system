// tables.js

const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get available tables
router.get('/available', (req, res) => {
  const query = 'SELECT * FROM Tables WHERE is_avail = TRUE';
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Check table exists or create new
router.post('/check', (req, res) => {
    const { table_no } = req.body;
    
    // First check if table exists
    const checkQuery = 'SELECT table_id FROM Tables WHERE table_no = ?';
    
    db.query(checkQuery, [table_no], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        
        if (results.length === 0) {
            // Create new table with default capacity 4
            const insertQuery = 'INSERT IGNORE INTO Tables (table_no, capacity) VALUES (?, 4)';
            db.query(insertQuery, [table_no], (err, result) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({
                    table_id: result.insertId,
                    created: true,
                    message: 'New table created with default capacity'
                });
            });
        } else {
            res.json({
                table_id: results[0].table_id,
                created: false,
                message: 'Table exists'
            });
        }
    });
});


module.exports = router;
