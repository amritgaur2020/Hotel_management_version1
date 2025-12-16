const pool = require('../config/database');

// Get all bookings
exports.getAllBookings = async (req, res) => {
  try {
    const query = `
      SELECT 
        b.*,
        CONCAT(g.first_name, ' ', g.last_name) as guest_name,
        g.email,
        g.phone,
        r.room_number,
        r.room_type,
        DATEDIFF(b.expected_check_out_date, b.check_in_date) as nights
      FROM bookings b
      JOIN guests g ON b.guest_id = g.guest_id
      JOIN rooms r ON b.room_id = r.room_id
      ORDER BY b.created_at DESC
    `;
    const [rows] = await pool.query(query);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ message: 'Error fetching bookings' });
  }
};

// Get active bookings (for check-out)
exports.getActiveBookings = async (req, res) => {
  try {
    const query = `
      SELECT 
        b.booking_id,
        CONCAT(g.first_name, ' ', g.last_name) as guest_name,
        r.room_number,
        r.room_type,
        r.price_per_night,
        b.check_in_date,
        b.expected_check_out_date,
        b.number_of_guests,
        b.advance_payment,
        DATEDIFF(b.expected_check_out_date, b.check_in_date) as nights
      FROM bookings b
      JOIN guests g ON b.guest_id = g.guest_id
      JOIN rooms r ON b.room_id = r.room_id
      WHERE b.status = 'Active'
      ORDER BY b.check_in_date DESC
    `;
    const [rows] = await pool.query(query);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching active bookings:', error);
    res.status(500).json({ message: 'Error fetching active bookings' });
  }
};

// Create new booking (check-in)
exports.checkIn = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    
    const {
      guest_id,
      room_id,
      check_in_date,
      expected_check_out_date,
      number_of_guests,
      advance_payment,
      special_requests
    } = req.body;

    // Check if room is available
    const [room] = await connection.query(
      'SELECT status FROM rooms WHERE room_id = ?',
      [room_id]
    );

    if (room.length === 0) {
      throw new Error('Room not found');
    }

    if (room[0].status !== 'Available') {
      throw new Error('Room is not available');
    }

    // Create booking
    const [result] = await connection.query(
      `INSERT INTO bookings 
       (guest_id, room_id, check_in_date, expected_check_out_date, 
        number_of_guests, advance_payment, special_requests, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Active')`,
      [guest_id, room_id, check_in_date, expected_check_out_date,
       number_of_guests, advance_payment || 0, special_requests || '']
    );

    // Update room status
    await connection.query(
      'UPDATE rooms SET status = ?, updated_at = NOW() WHERE room_id = ?',
      ['Occupied', room_id]
    );

    await connection.commit();
    
    res.status(201).json({
      message: 'Check-in successful',
      booking_id: result.insertId
    });

  } catch (error) {
    await connection.rollback();
    console.error('Error during check-in:', error);
    res.status(500).json({ message: error.message || 'Error during check-in' });
  } finally {
    connection.release();
  }
};

// Check-out with advance payment logic
exports.checkOut = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    
    const { id } = req.params;
    const {
      actual_check_out_date,
      additional_charges,
      additional_charges_description,
      payment_method,
      discount,
      discount_reason,
      total_amount,
      balance_due
    } = req.body;

    // Get booking details including advance payment
    const [booking] = await connection.query(
      'SELECT room_id, advance_payment FROM bookings WHERE booking_id = ?',
      [id]
    );

    if (booking.length === 0) {
      throw new Error('Booking not found');
    }

    const advancePayment = parseFloat(booking[0].advance_payment || 0);
    const totalBill = parseFloat(total_amount || 0);
    const remainingAmount = totalBill - advancePayment;

    // Determine payment status
    // If remaining amount is 0 or less, mark as Paid, otherwise Pending
    const paymentStatus = remainingAmount <= 0 ? 'Paid' : 'Pending';

    // Update booking
    await connection.query(
      `UPDATE bookings SET 
       status = 'Completed',
       actual_check_out_date = ?,
       updated_at = NOW()
       WHERE booking_id = ?`,
      [actual_check_out_date, id]
    );

    // Update room status to Available
    await connection.query(
      'UPDATE rooms SET status = ?, updated_at = NOW() WHERE room_id = ?',
      ['Available', booking[0].room_id]
    );

    // Create billing record with advance payment and remaining amount
    await connection.query(
      `INSERT INTO billings 
       (booking_id, total_amount, advance_payment, remaining_amount,
        additional_charges, additional_charges_description,
        discount, discount_reason, payment_method, payment_status, balance_due)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, totalBill, advancePayment, remainingAmount > 0 ? remainingAmount : 0,
       additional_charges || 0, additional_charges_description || '',
       discount || 0, discount_reason || '', payment_method,
       paymentStatus, balance_due || 0]
    );

    await connection.commit();
    
    res.json({ 
      message: 'Check-out completed successfully',
      payment_status: paymentStatus,
      advance_paid: advancePayment,
      remaining_amount: remainingAmount > 0 ? remainingAmount : 0
    });

  } catch (error) {
    await connection.rollback();
    console.error('Error during check-out:', error);
    res.status(500).json({ message: error.message || 'Error during check-out' });
  } finally {
    connection.release();
  }
};

// Get booking by ID
exports.getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT 
        b.*,
        CONCAT(g.first_name, ' ', g.last_name) as guest_name,
        g.email,
        g.phone,
        r.room_number,
        r.room_type,
        r.price_per_night,
        DATEDIFF(b.expected_check_out_date, b.check_in_date) as nights
      FROM bookings b
      JOIN guests g ON b.guest_id = g.guest_id
      JOIN rooms r ON b.room_id = r.room_id
      WHERE b.booking_id = ?
    `;
    const [rows] = await pool.query(query, [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching booking:', error);
    res.status(500).json({ message: 'Error fetching booking' });
  }
};

// Cancel booking
exports.cancelBooking = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    
    const { id } = req.params;

    // Get booking details
    const [booking] = await connection.query(
      'SELECT room_id, status FROM bookings WHERE booking_id = ?',
      [id]
    );

    if (booking.length === 0) {
      throw new Error('Booking not found');
    }

    if (booking[0].status === 'Completed') {
      throw new Error('Cannot cancel a completed booking');
    }

    // Update booking status
    await connection.query(
      'UPDATE bookings SET status = ?, updated_at = NOW() WHERE booking_id = ?',
      ['Cancelled', id]
    );

    // Update room status if it was Active
    if (booking[0].status === 'Active') {
      await connection.query(
        'UPDATE rooms SET status = ?, updated_at = NOW() WHERE room_id = ?',
        ['Available', booking[0].room_id]
      );
    }

    await connection.commit();
    res.json({ message: 'Booking cancelled successfully' });

  } catch (error) {
    await connection.rollback();
    console.error('Error cancelling booking:', error);
    res.status(500).json({ message: error.message || 'Error cancelling booking' });
  } finally {
    connection.release();
  }
};
