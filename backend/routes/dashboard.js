// dashboard.js(backend )

const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Dashboard overview statistics
router.get('/', async (req, res) => {
    try {
        // Todays's Reservations.
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        const startOfDay = `${yyyy}-${mm}-${dd} 00:00:00`;
        const endOfDay = `${yyyy}-${mm}-${dd} 23:59:59`;

        const reservationsQuery = `
            SELECT COUNT(*) as count FROM Reserves
            WHERE res_time >= ? AND res_time <= ? AND status = 'confirmed'
            `;
        const [reservations] = await db.promise().query(reservationsQuery, [startOfDay, endOfDay]);


        // Active orders (pending, preparing, ready)
        const activeOrdersQuery = `
      SELECT COUNT(*) as count FROM Orders
      WHERE status IN ('pending', 'preparing', 'ready')
    `;
        const [activeOrders] = await db.promise().query(activeOrdersQuery);

        // Available tables
        const availableTablesQuery = `
      SELECT COUNT(*) as count FROM Tables
      WHERE is_avail = TRUE
    `;
        const [availableTables] = await db.promise().query(availableTablesQuery);

        // Today's sales (assuming payment is tied to order and marked as completed)
        const salesQuery = `
      SELECT COALESCE(SUM(p.amount), 0) as total FROM Payments p
      JOIN Orders o ON p.order_id = o.order_id
      WHERE DATE(p.payment_time) = ? AND p.status = 'completed'
    `;
        const [sales] = await db.promise().query(salesQuery, [today]);

        // Sales trend for the past 7 days
        const salesTrendQuery = `
      SELECT DATE(p.payment_time) as date, COALESCE(SUM(p.amount), 0) as total
      FROM Payments p
      WHERE p.payment_time >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      AND p.payment_time <= CURDATE()
      AND p.status = 'completed'
      GROUP BY DATE(p.payment_time)
      ORDER BY date ASC
    `;
        const [salesTrend] = await db.promise().query(salesTrendQuery);

        res.json({
            todayReservations: reservations[0].count,
            activeOrders: activeOrders[0].count,
            availableTables: availableTables[0].count,
            todaySales: sales[0].total,
            salesTrend: salesTrend
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
