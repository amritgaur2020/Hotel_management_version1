const pool = require('../config/database');

// Get all guests
exports.getAllGuests = async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM guests ORDER BY created_at DESC'
        );
        res.json(rows);
    } catch (error) {
        console.error('Error fetching guests:', error);
        res.status(500).json({ message: 'Error fetching guests' });
    }
};

// Get guest by ID
exports.getGuestById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query(
            'SELECT * FROM guests WHERE guest_id = ?',
            [id]
        );
        
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Guest not found' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching guest:', error);
        res.status(500).json({ message: 'Error fetching guest' });
    }
};

// Create new guest
exports.createGuest = async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            email,
            phone,
            address,
            id_proof_type,
            id_proof_number
        } = req.body;
        
        const [result] = await pool.query(
            `INSERT INTO guests 
            (first_name, last_name, email, phone, address, id_proof_type, id_proof_number) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [first_name, last_name, email, phone, address || '', id_proof_type || null, id_proof_number || '']
        );
        
        res.status(201).json({
            message: 'Guest created successfully',
            guest_id: result.insertId
        });
    } catch (error) {
        console.error('Error creating guest:', error);
        
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Email already exists' });
        }
        
        res.status(500).json({ message: 'Error creating guest' });
    }
};

// Update guest
exports.updateGuest = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            first_name,
            last_name,
            email,
            phone,
            address,
            id_proof_type,
            id_proof_number
        } = req.body;
        
        const [result] = await pool.query(
            `UPDATE guests SET 
                first_name = ?, 
                last_name = ?, 
                email = ?, 
                phone = ?, 
                address = ?, 
                id_proof_type = ?, 
                id_proof_number = ?,
                updated_at = NOW()
            WHERE guest_id = ?`,
            [first_name, last_name, email, phone, address, id_proof_type, id_proof_number, id]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Guest not found' });
        }
        
        res.json({ message: 'Guest updated successfully' });
    } catch (error) {
        console.error('Error updating guest:', error);
        
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Email already exists' });
        }
        
        res.status(500).json({ message: 'Error updating guest' });
    }
};

// Delete guest
exports.deleteGuest = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if guest has active bookings
        const [bookings] = await pool.query(
            "SELECT COUNT(*) as count FROM bookings WHERE guest_id = ? AND status = 'Active'",
            [id]
        );
        
        if (bookings[0].count > 0) {
            return res.status(400).json({ 
                message: 'Cannot delete guest with active bookings' 
            });
        }
        
        const [result] = await pool.query(
            'DELETE FROM guests WHERE guest_id = ?',
            [id]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Guest not found' });
        }
        
        res.json({ message: 'Guest deleted successfully' });
    } catch (error) {
        console.error('Error deleting guest:', error);
        res.status(500).json({ message: 'Error deleting guest' });
    }
};

// Search guests
exports.searchGuests = async (req, res) => {
    try {
        const { query } = req.query;
        
        if (!query) {
            return res.status(400).json({ message: 'Search query is required' });
        }
        
        const searchPattern = `%${query}%`;
        const [rows] = await pool.query(
            `SELECT * FROM guests 
            WHERE first_name LIKE ? 
            OR last_name LIKE ? 
            OR email LIKE ? 
            OR phone LIKE ?
            ORDER BY created_at DESC`,
            [searchPattern, searchPattern, searchPattern, searchPattern]
        );
        
        res.json(rows);
    } catch (error) {
        console.error('Error searching guests:', error);
        res.status(500).json({ message: 'Error searching guests' });
    }
};
