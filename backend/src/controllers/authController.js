const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// Login
exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;
        
        console.log('🔐 Login attempt for username:', username);
        
        if (!username || !password) {
            console.log('❌ Missing username or password');
            return res.status(400).json({ message: 'Username and password are required' });
        }
        
        // Find user
        const [users] = await pool.query(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );
        
        if (users.length === 0) {
            console.log('❌ User not found:', username);
            return res.status(401).json({ message: 'Invalid credentials' });
        }
        
        const user = users[0];
        console.log('✅ User found:', user.username, '| Role:', user.role);
        
        // Compare password
        console.log('🔍 Comparing passwords...');
        console.log('Input password:', password);
        console.log('Stored hash:', user.password);
        
        const validPassword = await bcrypt.compare(password, user.password);
        
        console.log('Password match result:', validPassword);
        
        if (!validPassword) {
            console.log('❌ Password mismatch');
            return res.status(401).json({ message: 'Invalid credentials' });
        }
        
        console.log('✅ Password matched! Generating token...');
        
        // Generate JWT token
        const token = jwt.sign(
            { 
                userId: user.user_id, 
                username: user.username, 
                role: user.role 
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );
        
        console.log('✅ Login successful for:', username);
        
        res.json({
            message: 'Login successful',
            token,
            user: {
                userId: user.user_id,
                username: user.username,
                role: user.role,
                email: user.email
            }
        });
    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Change password
exports.changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body;
        const userId = req.user.userId;
        
        if (!current_password || !new_password) {
            return res.status(400).json({ message: 'Current and new passwords are required' });
        }
        
        if (new_password.length < 6) {
            return res.status(400).json({ message: 'New password must be at least 6 characters' });
        }
        
        // Get user
        const [users] = await pool.query(
            'SELECT password FROM users WHERE user_id = ?',
            [userId]
        );
        
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        // Verify current password
        const validPassword = await bcrypt.compare(current_password, users[0].password);
        
        if (!validPassword) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }
        
        // Hash new password
        const hashedPassword = await bcrypt.hash(new_password, 10);
        
        // Update password
        await pool.query(
            'UPDATE users SET password = ?, updated_at = NOW() WHERE user_id = ?',
            [hashedPassword, userId]
        );
        
        res.json({ message: 'Password changed successfully' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Get current user
exports.getCurrentUser = async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const [users] = await pool.query(
            'SELECT user_id, username, role, email, created_at FROM users WHERE user_id = ?',
            [userId]
        );
        
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        res.json(users[0]);
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
