const mysql = require('mysql2');
const readline = require('readline');
const fs = require('fs');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log('===========================================');
console.log('   Hotel Management Database Setup');
console.log('===========================================\n');

// Ask for MySQL credentials
rl.question('Enter MySQL Host (press Enter for localhost): ', (host) => {
    host = host.trim() || 'localhost';
    
    rl.question('Enter MySQL Username (press Enter for root): ', (user) => {
        user = user.trim() || 'root';
        
        rl.question('Enter MySQL Password (leave blank if no password): ', (password) => {
            
            console.log('\n🔄 Connecting to MySQL...\n');
            
            // Create connection without database first
            const connection = mysql.createConnection({
                host: host,
                user: user,
                password: password,
                multipleStatements: true
            });

            connection.connect((err) => {
                if (err) {
                    console.error('❌ Connection failed!');
                    console.error('Error:', err.message);
                    console.log('\nPlease check:');
                    console.log('1. MySQL is running (Services → MySQL80)');
                    console.log('2. Username and password are correct');
                    console.log('3. Try these passwords: blank, root, admin, password\n');
                    rl.close();
                    process.exit(1);
                }

                console.log('✅ Connected to MySQL!\n');
                console.log('🔄 Creating database and tables...\n');

                // SQL to create database and tables
                const sql = `
                    CREATE DATABASE IF NOT EXISTS hotel_management;
                    USE hotel_management;

                    CREATE TABLE IF NOT EXISTS users (
                        user_id INT PRIMARY KEY AUTO_INCREMENT,
                        username VARCHAR(50) UNIQUE NOT NULL,
                        password VARCHAR(255) NOT NULL,
                        role ENUM('Admin', 'Manager', 'Receptionist') DEFAULT 'Receptionist',
                        email VARCHAR(100),
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    );

                    CREATE TABLE IF NOT EXISTS rooms (
                        room_id INT PRIMARY KEY AUTO_INCREMENT,
                        room_number VARCHAR(10) UNIQUE NOT NULL,
                        room_type ENUM('Single', 'Double', 'Suite', 'Deluxe') NOT NULL,
                        price_per_night DECIMAL(10, 2) NOT NULL,
                        status ENUM('Available', 'Occupied', 'Maintenance') DEFAULT 'Available',
                        max_occupancy INT NOT NULL,
                        description TEXT,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    );

                    CREATE TABLE IF NOT EXISTS guests (
                        guest_id INT PRIMARY KEY AUTO_INCREMENT,
                        first_name VARCHAR(50) NOT NULL,
                        last_name VARCHAR(50) NOT NULL,
                        email VARCHAR(100) UNIQUE NOT NULL,
                        phone VARCHAR(20) NOT NULL,
                        address TEXT,
                        id_proof_type ENUM('Passport', 'Driving License', 'Aadhar Card', 'Voter ID'),
                        id_proof_number VARCHAR(50),
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    );

                    CREATE TABLE IF NOT EXISTS bookings (
                        booking_id INT PRIMARY KEY AUTO_INCREMENT,
                        guest_id INT NOT NULL,
                        room_id INT NOT NULL,
                        check_in_date DATE NOT NULL,
                        expected_check_out_date DATE NOT NULL,
                        actual_check_out_date DATE,
                        number_of_guests INT NOT NULL,
                        advance_payment DECIMAL(10, 2) DEFAULT 0,
                        status ENUM('Active', 'Completed', 'Cancelled') DEFAULT 'Active',
                        special_requests TEXT,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        FOREIGN KEY (guest_id) REFERENCES guests(guest_id) ON DELETE CASCADE,
                        FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
                    );

                    CREATE TABLE IF NOT EXISTS billings (
                        billing_id INT PRIMARY KEY AUTO_INCREMENT,
                        booking_id INT NOT NULL,
                        total_amount DECIMAL(10, 2) NOT NULL,
                        additional_charges DECIMAL(10, 2) DEFAULT 0,
                        additional_charges_description TEXT,
                        discount DECIMAL(10, 2) DEFAULT 0,
                        discount_reason TEXT,
                        payment_method ENUM('Cash', 'Credit Card', 'Debit Card', 'UPI', 'Net Banking') NOT NULL,
                        payment_status ENUM('Paid', 'Pending', 'Partial') DEFAULT 'Pending',
                        balance_due DECIMAL(10, 2) DEFAULT 0,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE
                    );

                    CREATE TABLE IF NOT EXISTS hotel_settings (
                        settings_id INT PRIMARY KEY AUTO_INCREMENT,
                        hotel_name VARCHAR(255) NOT NULL,
                        address TEXT,
                        phone VARCHAR(20),
                        email VARCHAR(100),
                        tax_rate DECIMAL(5, 2) DEFAULT 12.00,
                        currency_symbol VARCHAR(10) DEFAULT '₹',
                        check_in_time TIME DEFAULT '14:00:00',
                        check_out_time TIME DEFAULT '12:00:00',
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    );

                    INSERT IGNORE INTO users (username, password, role, email) 
                    VALUES ('admin', '$2a$10$rqFgLhJq3LfPJzLZ3VrJB.xW8BYLj9fKPPLjD/8fqGxF5uVY8yVHW', 'Admin', 'admin@hotel.com');

                    INSERT IGNORE INTO rooms (room_number, room_type, price_per_night, max_occupancy, status, description) VALUES
                    ('101', 'Single', 1500.00, 1, 'Available', 'Cozy single room with city view'),
                    ('102', 'Double', 2500.00, 2, 'Available', 'Spacious double room with balcony'),
                    ('201', 'Deluxe', 4000.00, 3, 'Available', 'Luxury deluxe room with premium amenities'),
                    ('202', 'Suite', 6000.00, 4, 'Available', 'Executive suite with separate living area'),
                    ('301', 'Single', 1500.00, 1, 'Occupied', 'Single room on third floor');

                    INSERT IGNORE INTO hotel_settings (hotel_name, address, phone, email) 
                    VALUES ('Grand Hotel', '123 Main Street, City', '+91-1234567890', 'info@grandhotel.com');
                `;

                connection.query(sql, (err, results) => {
                    if (err) {
                        console.error('❌ Error creating database:', err.message);
                        connection.end();
                        rl.close();
                        process.exit(1);
                    }

                    console.log('✅ Database created: hotel_management');
                    console.log('✅ Tables created successfully!');
                    console.log('✅ Sample data inserted!');
                    console.log('\n📊 Database Summary:');
                    console.log('   - Users: 1 (admin)');
                    console.log('   - Rooms: 5 sample rooms');
                    console.log('   - Hotel settings configured');
                    
                    console.log('\n📝 Updating .env file...');
                    
                    // Update .env file
                    const envContent = `NODE_ENV=development
PORT=3000

DB_HOST=${host}
DB_USER=${user}
DB_PASSWORD=${password}
DB_NAME=hotel_management

JWT_SECRET=hotel-management-secret-key-2024-production
JWT_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:5173`;

                    fs.writeFileSync('.env', envContent);
                    console.log('✅ .env file updated!');
                    
                    console.log('\n===========================================');
                    console.log('   ✅ Setup Complete!');
                    console.log('===========================================');
                    console.log('\n🚀 You can now start your server with:');
                    console.log('   npm start\n');
                    console.log('🔑 Login credentials:');
                    console.log('   Username: admin');
                    console.log('   Password: admin123\n');
                    console.log('💡 Your MySQL password for this session: ' + (password || '(blank)'));
                    console.log('\n📊 View database in MySQL Workbench:');
                    console.log('   1. Open MySQL Workbench');
                    console.log('   2. Connect with password: ' + (password || '(blank)'));
                    console.log('   3. Look for "hotel_management" database\n');

                    connection.end();
                    rl.close();
                });
            });
        });
    });
});
