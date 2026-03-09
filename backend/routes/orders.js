// order.js

const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Create new order
router.post('/', (req, res) => {
    const { table_id, customer_id, emp_id, items, total_amount } = req.body;
    
    // Start transaction
    db.beginTransaction((err) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        // Create order
        // const orderQuery = 'INSERT INTO Orders (table_id, customer_id, emp_id, total_amount) VALUES (?, ?, ?, ?)';
        const orderQuery = 'INSERT INTO Orders (table_id, customer_id, emp_id, total_amount, status) VALUES (?, ?, ?, ?, "pending")';
        
        db.query(orderQuery, [table_id, customer_id, emp_id, total_amount], (err, orderResult) => {
            if (err) {
                return db.rollback(() => {
                    res.status(500).json({ error: err.message });
                });
            }
            
            const orderId = orderResult.insertId;
            
            // Insert order items
            const itemsQuery = 'INSERT INTO Contains (quantity, amount, item_id, order_id) VALUES ?';
            const itemsData = items.map(item => [item.quantity, item.amount, item.item_id, orderId]);
            
            db.query(itemsQuery, [itemsData], (err, itemsResult) => {
                if (err) {
                    return db.rollback(() => {
                        res.status(500).json({ error: err.message });
                    });
                }
                
                // Update table availability
                const updateTableQuery = 'UPDATE Tables SET is_avail = FALSE WHERE table_id = ?';
                
                db.query(updateTableQuery, [table_id], (err, updateResult) => {
                    if (err) {
                        return db.rollback(() => {
                            res.status(500).json({ error: err.message });
                        });
                    }
                    
                    db.commit((err) => {
                        if (err) {
                            return db.rollback(() => {
                                res.status(500).json({ error: err.message });
                            });
                        }
                        
                        res.json({
                            success: true,
                            orderId: orderId,
                            message: 'Order created successfully'
                        });
                    });
                });
            });
        });
    });
});

// Get all orders
router.get('/', (req, res) => {
    const query = `
        SELECT o.*, c.name as customer_name, e.name as employee_name, t.table_no
        FROM Orders o
        LEFT JOIN Customers c ON o.customer_id = c.customer_id
        LEFT JOIN Employees e ON o.emp_id = e.emp_id
        LEFT JOIN Tables t ON o.table_id = t.table_id
        ORDER BY o.order_time DESC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});


// Mark order as served
// order.js
router.patch('/:id/served', (req, res) => {
  const orderId = req.params.id;

  // Step 1: Mark this order as served
  const serveOrderQuery = 'UPDATE Orders SET status = "served" WHERE order_id = ?';
  db.query(serveOrderQuery, [orderId], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Order not found' });

    // Step 2: Find the table_id for this order
    const getTableQuery = 'SELECT table_id FROM Orders WHERE order_id = ?';
    db.query(getTableQuery, [orderId], (err, tableResult) => {
      if (err) return res.status(500).json({ error: err.message });
      if (tableResult.length === 0) return res.status(404).json({ error: 'Order not found' });

      const tableId = tableResult[0].table_id;

      // Step 3: Check if there are any other non-served, non-cancelled orders for this table
      const checkOrdersQuery = `
        SELECT COUNT(*) as cnt FROM Orders
        WHERE table_id = ? AND status NOT IN ('served', 'cancelled')
      `;
      db.query(checkOrdersQuery, [tableId], (err, countResult) => {
        if (err) return res.status(500).json({ error: err.message });

        if (countResult[0].cnt === 0) {
          // Step 4: If no active orders, mark the table as available
          const updateTableQuery = 'UPDATE Tables SET is_avail = TRUE WHERE table_id = ?';
          db.query(updateTableQuery, [tableId], (err, updateResult) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Order marked as served and table is now available.' });
          });
        } else {
          res.json({ success: true, message: 'Order marked as served.' });
        }
      });
    });
  });
});


// Delete order
router.delete('/:id', (req, res) => {
  const query = 'DELETE FROM Orders WHERE order_id = ?';
  db.query(query, [req.params.id], (err, result) => {
    if (err) {
      console.error('Delete order error:', err); // <-- Add this
      return res.status(500).json({ error: err.message });
    }
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Order not found' });
    res.json({ success: true, message: 'Order deleted successfully' });
  });
});


module.exports = router;
