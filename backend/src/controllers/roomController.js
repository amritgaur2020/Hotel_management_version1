const pool = require('../config/database');

// Get all rooms
exports.getAllRooms = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM rooms ORDER BY room_number');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching rooms:', error);
        res.status(500).json({ message: 'Error fetching rooms' });
    }
};

// Get available rooms
exports.getAvailableRooms = async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT * FROM rooms WHERE status = 'Available' ORDER BY room_number"
        );
        res.json(rows);
    } catch (error) {
        console.error('Error fetching available rooms:', error);
        res.status(500).json({ message: 'Error fetching available rooms' });
    }
};

// Get room by ID
exports.getRoomById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query('SELECT * FROM rooms WHERE room_id = ?', [id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Room not found' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching room:', error);
        res.status(500).json({ message: 'Error fetching room' });
    }
};

// Create new room
exports.createRoom = async (req, res) => {
    try {
        const {
            room_number,
            room_type,
            price_per_night,
            max_occupancy,
            status,
            description
        } = req.body;
        
        const [result] = await pool.query(
            `INSERT INTO rooms (room_number, room_type, price_per_night, max_occupancy, status, description) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [room_number, room_type, price_per_night, max_occupancy, status || 'Available', description || '']
        );
        
        res.status(201).json({
            message: 'Room created successfully',
            room_id: result.insertId
        });
    } catch (error) {
        console.error('Error creating room:', error);
        
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Room number already exists' });
        }
        
        res.status(500).json({ message: 'Error creating room' });
    }
};

// Update room
exports.updateRoom = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            room_number,
            room_type,
            price_per_night,
            max_occupancy,
            status,
            description
        } = req.body;
        
        const [result] = await pool.query(
            `UPDATE rooms SET 
                room_number = ?, 
                room_type = ?, 
                price_per_night = ?, 
                max_occupancy = ?, 
                status = ?, 
                description = ?,
                updated_at = NOW()
             WHERE room_id = ?`,
            [room_number, room_type, price_per_night, max_occupancy, status, description, id]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Room not found' });
        }
        
        res.json({ message: 'Room updated successfully' });
    } catch (error) {
        console.error('Error updating room:', error);
        
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Room number already exists' });
        }
        
        res.status(500).json({ message: 'Error updating room' });
    }
};

// Delete room
exports.deleteRoom = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if room has active bookings
        const [bookings] = await pool.query(
            "SELECT COUNT(*) as count FROM bookings WHERE room_id = ? AND status = 'Active'",
            [id]
        );
        
        if (bookings[0].count > 0) {
            return res.status(400).json({ 
                message: 'Cannot delete room with active bookings' 
            });
        }
        
        const [result] = await pool.query('DELETE FROM rooms WHERE room_id = ?', [id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Room not found' });
        }
        
        res.json({ message: 'Room deleted successfully' });
    } catch (error) {
        console.error('Error deleting room:', error);
        res.status(500).json({ message: 'Error deleting room' });
    }
};
