// manu.js

const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all menu items
// Get all menu items (for manager: show all; for customer: show only available)
router.get('/', (req, res) => {
  // Default to only available items (for customer)
  let query = 'SELECT * FROM Menu_items WHERE is_avail = TRUE';
  // If the manager requests all items (e.g., /menu?all=true)
  if (req.query.all === 'true') {
    query = 'SELECT * FROM Menu_items';
  }
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});


// Get menu by category
router.get('/category/:category', (req, res) => {
    const query = 'SELECT * FROM Menu_items WHERE category = ? AND is_avail = TRUE';
    db.query(query, [req.params.category], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// Get a single menu item by ID
router.get('/:id', (req, res) => {
  const query = 'SELECT * FROM Menu_items WHERE item_id = ?';
  db.query(query, [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ error: 'Menu item not found' });
    res.json(results[0]);
  });
});


// Add a menu item
router.post('/', (req, res) => {
  const { item_name, price, category, description, image_url, is_avail } = req.body;
  const query = 'INSERT INTO Menu_items (item_name, price, category, description, image_url, is_avail) VALUES (?, ?, ?, ?, ?, ?)';
  db.query(query, [item_name, price, category, description, image_url, is_avail], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, item_id: result.insertId });
  });
});

// Edit a menu item
router.put('/:id', (req, res) => {
  const { item_name, price, category, description, image_url, is_avail } = req.body;
  const query = 'UPDATE Menu_items SET item_name=?, price=?, category=?, description=?, image_url=?, is_avail=? WHERE item_id=?';
  db.query(query, [item_name, price, category, description, image_url, is_avail, req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

// Delete a menu item
router.delete('/:id', (req, res) => {
  db.query('DELETE FROM Menu_items WHERE item_id=?', [req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

// Toggle availability
router.patch('/:id/availability', (req, res) => {
  const { is_avail } = req.body;
  db.query('UPDATE Menu_items SET is_avail=? WHERE item_id=?', [is_avail, req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

module.exports = router;
