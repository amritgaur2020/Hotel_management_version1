const pool = require('../config/database');

exports.getDashboardSummary = async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        console.log('📅 Today\'s date:', today);

        // Today's check-ins
        const [checkIns] = await pool.query(
            `SELECT COUNT(*) as count FROM bookings 
            WHERE DATE(check_in_date) = ? AND status = 'Active'`,
            [today]
        );

        // Today's check-outs
        const [checkOuts] = await pool.query(
            `SELECT COUNT(*) as count FROM bookings 
            WHERE DATE(actual_check_out_date) = ? AND status = 'Completed'`,
            [today]
        );

        // Available rooms
        const [availableRooms] = await pool.query(
            `SELECT COUNT(*) as count FROM rooms WHERE status = 'Available'`
        );

        // Occupied rooms
        const [occupiedRooms] = await pool.query(
            `SELECT COUNT(*) as count FROM rooms WHERE status = 'Occupied'`
        );

        // Today's revenue from billings table
        console.log('💰 Querying revenue for date:', today);
        
        const [revenue] = await pool.query(
            `SELECT COALESCE(SUM(b.total_amount), 0) as total
            FROM billings b
            JOIN bookings bk ON b.booking_id = bk.booking_id
            WHERE DATE(bk.actual_check_out_date) = ?`,
            [today]
        );

        console.log('💵 Revenue result:', revenue);
        console.log('💰 Total amount:', revenue[0].total);

        const result = {
            todayCheckIns: checkIns[0].count,
            todayCheckOuts: checkOuts[0].count,
            availableRooms: availableRooms[0].count,
            occupiedRooms: occupiedRooms[0].count,
            todayRevenue: parseFloat(revenue[0].total) || 0
        };

        console.log('✅ Sending response:', result);
        res.json(result);
    } catch (error) {
        console.error('❌ Error fetching dashboard summary:', error);
        res.status(500).json({ message: 'Error fetching dashboard summary' });
    }
};

exports.getUpcomingBookings = async (req, res) => {
    try {
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);

        const todayStr = today.toISOString().split('T')[0];
        const nextWeekStr = nextWeek.toISOString().split('T')[0];

        const query = `
            SELECT 
                b.booking_id,
                b.check_in_date,
                b.expected_check_out_date,
                CONCAT(g.first_name, ' ', g.last_name) as guest_name,
                r.room_number,
                r.room_type
            FROM bookings b
            JOIN guests g ON b.guest_id = g.guest_id
            JOIN rooms r ON b.room_id = r.room_id
            WHERE b.check_in_date BETWEEN ? AND ?
            AND b.status IN ('Confirmed', 'Pending')
            ORDER BY b.check_in_date ASC
            LIMIT 10
        `;

        const [rows] = await pool.query(query, [todayStr, nextWeekStr]);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching upcoming bookings:', error);
        res.status(500).json({ message: 'Error fetching upcoming bookings' });
    }
};
