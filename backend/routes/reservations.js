const express = require('express');
const router = express.Router();
const db = require('../config/database');

// SPECIFIC ROUTES FIRST
// Get all reservations (with sorting)
router.get('/', (req, res) => {
  const sort = req.query.sort === 'asc' ? 'ASC' : 'DESC';
  const query = `
    SELECT r.*, c.name, c.phone, c.email_id, t.table_no 
    FROM Reserves r 
    JOIN Customers c ON r.customer_id = c.customer_id 
    JOIN Tables t ON r.table_id = t.table_id 
    ORDER BY r.res_time ${sort}
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Create reservation
// In your POST /reservations route in reservations.js
router.post('/', (req, res) => {
  const { name, phone, email, guests, date, time } = req.body;
  const reservationTime = `${date} ${time}`;

  // First, check if the customer already has a reservation at this time
  const checkQuery = `
    SELECT r.* FROM Reserves r
    JOIN Customers c ON r.customer_id = c.customer_id
    WHERE c.email_id = ? AND r.res_time = ?
  `;
  
  db.query(checkQuery, [email, reservationTime], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length > 0) return res.status(400).json({ error: 'You already have a reservation at this time' });

    // Proceed with creating customer
    const customerQuery = 'INSERT INTO Customers (name, phone, email_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE customer_id=LAST_INSERT_ID(customer_id)';
    
    db.query(customerQuery, [name, phone, email], (err, customerResult) => {
      if (err) return res.status(500).json({ error: err.message });
      
      const customerId = customerResult.insertId;
      
      // Find available tables (ADDED MISSING TABLE QUERY)
      const tableQuery = 'SELECT table_id FROM Tables WHERE capacity >= ? AND is_avail = TRUE ORDER BY capacity ASC LIMIT 1';
      
      db.query(tableQuery, [guests], (err, tableResults) => { // <- tableResults defined here
        if (err) return res.status(500).json({ error: err.message });
        if (tableResults.length === 0) return res.status(400).json({ error: 'No available tables for the requested capacity' });

        const tableId = tableResults[0].table_id;
        
        // Create reservation
        const reservationQuery = 'INSERT INTO Reserves (guests, res_time, table_id, customer_id, status) VALUES (?, ?, ?, ?, "confirmed")';
        
        db.query(reservationQuery, [guests, reservationTime, tableId, customerId], (err, reservationResult) => {
          if (err) return res.status(500).json({ error: err.message });
          
          res.json({
            success: true,
            reservationId: reservationResult.insertId,
            tableId: tableId,
            message: 'Reservation confirmed successfully'
          });
        });
      });
    });
  });
});


// PARAMETERIZED ROUTES LAST
// Get single reservation
router.get('/:id', (req, res) => {
  const query = `
    SELECT r.*, c.name, c.phone, c.email_id, t.table_no 
    FROM Reserves r 
    JOIN Customers c ON r.customer_id = c.customer_id 
    JOIN Tables t ON r.table_id = t.table_id 
    WHERE r.res_id = ?
  `;
  db.query(query, [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ message: 'Reservation not found' });
    res.json(results[0]);
  });
});

// Update reservation
router.put('/:id', (req, res) => {
  const { guests, date, time, status } = req.body;
  const res_time = `${date} ${time}`;
  const query = `
    UPDATE Reserves 
    SET guests = ?, res_time = ?, status = ?
    WHERE res_id = ?
  `;
  db.query(query, [guests, res_time, status, req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Reservation not found' });
    res.json({ message: 'Reservation updated successfully' });
  });
});

// Delete reservation
router.delete('/:id', (req, res) => {
  console.log('DELETE route hit with ID:', req.params.id); // Debug log
  const query = 'DELETE FROM Reserves WHERE res_id = ?';
  db.query(query, [req.params.id], (err, result) => {
    if (err) {
      console.error('Database error:', err); // Debug log
      return res.status(500).json({ error: err.message });
    }
    if (result.affectedRows === 0) {
      console.log('No reservation found with ID:', req.params.id); // Debug log
      return res.status(404).json({ message: 'Reservation not found' });
    }
    console.log('Reservation deleted successfully'); // Debug log
    res.json({ message: 'Reservation deleted successfully' });
  });
});

module.exports = router;
