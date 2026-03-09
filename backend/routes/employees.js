const express = require('express');
const router = express.Router();
const db = require('../config/database');

// List all employees
router.get('/', (req, res) => {
  const query = 'SELECT * FROM Employees';
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Get a single employee
router.get('/:id', (req, res) => {
  const query = 'SELECT * FROM Employees WHERE emp_id = ?';
  db.query(query, [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!results.length) return res.status(404).json({ message: 'Employee not found' });
    res.json(results[0]);
  });
});

// Add a new employee
router.post('/', (req, res) => {
  const { name, phone, role, hire_date, username, password } = req.body;
  // In production, hash the password! This is just for demo.
  const query = 'INSERT INTO Employees (name, phone, role, hire_date, username, password) VALUES (?, ?, ?, ?, ?, ?)';
  db.query(query, [name, phone, role, hire_date, username, password], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ employee: { emp_id: result.insertId, name, phone, role, hire_date, username } });
  });
});

// Update an employee
router.put('/:id', (req, res) => {
  const { name, phone, role, hire_date, username, password } = req.body;
  // In production, hash the password! This is just for demo.
  const query = 'UPDATE Employees SET name = ?, phone = ?, role = ?, hire_date = ?, username = ?, password = ? WHERE emp_id = ?';
  db.query(query, [name, phone, role, hire_date, username, password, req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!result.affectedRows) return res.status(404).json({ message: 'Employee not found' });
    res.json({ message: 'Employee updated successfully' });
  });
});

// Delete an employee
router.delete('/:id', (req, res) => {
  const query = 'DELETE FROM Employees WHERE emp_id = ?';
  db.query(query, [req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!result.affectedRows) return res.status(404).json({ message: 'Employee not found' });
    res.json({ message: 'Employee deleted successfully' });
  });
});

module.exports = router;
