const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Employee login
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    
    const query = 'SELECT * FROM Employees WHERE username = ? AND password = ?';
    db.query(query, [username, password], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        if (results.length > 0) {
            const employee = results[0];
            res.json({
                success: true,
                employee: {
                    id: employee.emp_id,
                    name: employee.name,
                    role: employee.role
                }
            });
        } else {
            res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
    });
});

module.exports = router;
