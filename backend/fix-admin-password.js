const bcrypt = require('bcryptjs');
const mysql = require('mysql2');
require('dotenv').config();

console.log('🔧 Fixing admin password...\n');

// Generate hash for admin123
bcrypt.hash('admin123', 10, (err, hash) => {
    if (err) {
        console.error('Error generating hash:', err);
        return;
    }
    
    console.log('✅ Generated hash for password: admin123');
    console.log('Hash:', hash);
    
    // Connect to database
    const connection = mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'hotel_management'
    });
    
    connection.connect((err) => {
        if (err) {
            console.error('❌ Database connection failed:', err.message);
            return;
        }
        
        console.log('✅ Connected to database');
        
        // Update admin password
        connection.query(
            'UPDATE users SET password = ? WHERE username = ?',
            [hash, 'admin'],
            (err, result) => {
                if (err) {
                    console.error('❌ Update failed:', err.message);
                    connection.end();
                    return;
                }
                
                console.log('✅ Admin password updated successfully!');
                console.log('Rows affected:', result.affectedRows);
                console.log('\n=================================');
                console.log('Login credentials:');
                console.log('Username: admin');
                console.log('Password: admin123');
                console.log('=================================\n');
                
                connection.end();
            }
        );
    });
});
