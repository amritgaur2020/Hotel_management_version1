const pool = require('../config/database');

// Get hotel settings
exports.getHotelSettings = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM hotel_settings LIMIT 1');
        
        if (rows.length === 0) {
            // Return default settings if none exist
            return res.json({
                hotel_name: '',
                address: '',
                phone: '',
                email: '',
                tax_rate: 12,
                currency_symbol: '₹',
                check_in_time: '14:00',
                check_out_time: '12:00'
            });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching hotel settings:', error);
        res.status(500).json({ message: 'Error fetching settings' });
    }
};

// Update hotel settings
exports.updateHotelSettings = async (req, res) => {
    try {
        const {
            hotel_name,
            address,
            phone,
            email,
            tax_rate,
            currency_symbol,
            check_in_time,
            check_out_time
        } = req.body;
        
        // Check if settings exist
        const [existing] = await pool.query('SELECT * FROM hotel_settings LIMIT 1');
        
        if (existing.length === 0) {
            // Insert new settings
            await pool.query(
                `INSERT INTO hotel_settings 
                (hotel_name, address, phone, email, tax_rate, currency_symbol, check_in_time, check_out_time) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [hotel_name, address, phone, email, tax_rate, currency_symbol, check_in_time, check_out_time]
            );
        } else {
            // Update existing settings
            await pool.query(
                `UPDATE hotel_settings SET 
                hotel_name = ?, address = ?, phone = ?, email = ?, 
                tax_rate = ?, currency_symbol = ?, check_in_time = ?, check_out_time = ?, 
                updated_at = NOW()
                WHERE settings_id = ?`,
                [hotel_name, address, phone, email, tax_rate, currency_symbol, check_in_time, check_out_time, existing[0].settings_id]
            );
        }
        
        res.json({ message: 'Settings updated successfully' });
    } catch (error) {
        console.error('Error updating settings:', error);
        res.status(500).json({ message: 'Error updating settings' });
    }
};
