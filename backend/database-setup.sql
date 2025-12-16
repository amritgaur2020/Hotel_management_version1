-- Create database if not exists
CREATE DATABASE IF NOT EXISTS hotel_management;
USE hotel_management;

-- Users table for authentication
CREATE TABLE IF NOT EXISTS users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'Manager', 'Receptionist') DEFAULT 'Receptionist',
    email VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Rooms table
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

-- Guests table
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

-- Bookings table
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

-- Billings table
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

-- Hotel settings table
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

-- Insert default admin user (password: admin123)
INSERT INTO users (username, password, role, email) 
VALUES ('admin', '$2a$10$rqFgLhJq3LfPJzLZ3VrJB.xW8BYLj9fKPPLjD/8fqGxF5uVY8yVHW', 'Admin', 'admin@hotel.com')
ON DUPLICATE KEY UPDATE username = username;

-- Insert sample rooms
INSERT INTO rooms (room_number, room_type, price_per_night, max_occupancy, status, description) VALUES
('101', 'Single', 1500.00, 1, 'Available', 'Cozy single room with city view'),
('102', 'Double', 2500.00, 2, 'Available', 'Spacious double room with balcony'),
('201', 'Deluxe', 4000.00, 3, 'Available', 'Luxury deluxe room with premium amenities'),
('202', 'Suite', 6000.00, 4, 'Available', 'Executive suite with separate living area'),
('301', 'Single', 1500.00, 1, 'Occupied', 'Single room on third floor')
ON DUPLICATE KEY UPDATE room_number = room_number;

-- Insert default hotel settings
INSERT INTO hotel_settings (hotel_name, address, phone, email, tax_rate, currency_symbol) 
VALUES ('Grand Hotel', '123 Main Street, City', '+91-1234567890', 'info@grandhotel.com', 12.00, '₹')
ON DUPLICATE KEY UPDATE hotel_name = hotel_name;

-- Create indexes for better performance
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_dates ON bookings(check_in_date, expected_check_out_date);
CREATE INDEX idx_rooms_status ON rooms(status);
CREATE INDEX idx_guests_email ON guests(email);
CREATE INDEX idx_billings_status ON billings(payment_status);

SELECT 'Database setup completed successfully!' as Message;
