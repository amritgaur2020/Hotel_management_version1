const db = require('../config/database');

// Helper to generate a unique invoice number
const generateInvoiceNumber = () => {
  return 'INV-' + Date.now().toString().slice(-6) + Math.random().toString(36).substr(2, 3).toUpperCase();
};

// Calculate room charges based on booking details and settings
const calculateRoomCharges = async (bookingId) => {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT
        b.check_in_date, b.actual_check_out_date,
        r.base_price
      FROM bookings b
      JOIN rooms r ON b.room_id = r.id
      WHERE b.id = ?;
    `;
    db.get(query, [bookingId], (err, row) => {
      if (err) {
        return reject(err);
      }
      if (!row) {
        return reject(new Error('Booking not found for invoice calculation.'));
      }

      const checkIn = new Date(row.check_in_date);
      const checkOut = new Date(row.actual_check_out_date);
      const diffTime = Math.abs(checkOut - checkIn);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const numberOfNights = diffDays > 0 ? diffDays : 1; // Minimum 1 night charge

      const roomCharges = numberOfNights * row.base_price;
      resolve(roomCharges);
    });
  });
};

// Add a new invoice for a completed booking
const addInvoice = async (req, res) => {
  const { booking_id, extra_services_charges = 0, discount = 0, payment_mode } = req.body;

  if (!booking_id || !payment_mode) {
    return res.status(400).json({ message: 'Booking ID and payment mode are required.' });
  }

  try {
    // Check if an invoice already exists for this booking
    const existingInvoice = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM invoices WHERE booking_id = ?', [booking_id], (err, row) => {
        if (err) reject(err);
        resolve(row);
      });
    });

    if (existingInvoice) {
      return res.status(409).json({ message: 'An invoice already exists for this booking.' });
    }

    // Fetch booking details to ensure it's completed
    const bookingDetails = await new Promise((resolve, reject) => {
      db.get('SELECT status, actual_check_out_date FROM bookings WHERE id = ?', [booking_id], (err, row) => {
        if (err) reject(err);
        if (!row) reject(new Error('Booking not found.'));
        resolve(row);
      });
    });

    if (bookingDetails.status !== 'Completed') {
      return res.status(400).json({ message: 'Invoice can only be generated for completed bookings.' });
    }
    if (!bookingDetails.actual_check_out_date) {
        return res.status(400).json({ message: 'Actual check-out date must be set for invoice generation.' });
    }

    const room_charges = await calculateRoomCharges(booking_id);

    // Get hotel settings for tax percentage
    const settings = await new Promise((resolve, reject) => {
      db.get('SELECT tax_percentage FROM settings LIMIT 1', [], (err, row) => {
        if (err) reject(err);
        resolve(row || { tax_percentage: 0 }); // Default to 0 if no settings
      });
    });

    const tax_percentage = settings.tax_percentage || 0;
    const subtotal = room_charges + parseFloat(extra_services_charges) - parseFloat(discount);
    const gst_amount = subtotal * (tax_percentage / 100);
    const total_amount = subtotal + gst_amount;
    const invoice_number = generateInvoiceNumber();
    const invoice_date = new Date().toISOString().split('T')[0]; // Today's date

    db.run(
      'INSERT INTO invoices (invoice_number, booking_id, room_charges, extra_services_charges, discount, gst_amount, total_amount, payment_mode, invoice_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [invoice_number, booking_id, room_charges, extra_services_charges, discount, gst_amount, total_amount, payment_mode, invoice_date],
      function (err) {
        if (err) {
          return res.status(500).json({ message: 'Database error during invoice creation', error: err.message });
        }
        res.status(201).json({ message: 'Invoice generated successfully', invoiceId: this.lastID, invoice_number: invoice_number });
      }
    );
  } catch (error) {
    console.error('Error generating invoice:', error.message);
    res.status(500).json({ message: 'Failed to generate invoice', error: error.message });
  }
};

// Get all invoices with associated booking, room, and guest details
const getAllInvoices = (req, res) => {
  const query = `
    SELECT
      i.id, i.invoice_number, i.room_charges, i.extra_services_charges, i.discount, i.gst_amount, i.total_amount, i.payment_mode, i.invoice_date,
      b.booking_id, b.check_in_date, b.actual_check_out_date,
      r.room_number, r.room_type, r.base_price,
      g.full_name AS guest_name, g.phone_number AS guest_phone
    FROM invoices i
    JOIN bookings b ON i.booking_id = b.id
    JOIN rooms r ON b.room_id = r.id
    JOIN guests g ON b.guest_id = g.id
    ORDER BY i.invoice_date DESC;
  `;
  db.all(query, [], (err, invoices) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.json(invoices);
  });
};

// Get a single invoice by ID with full details
const getInvoiceById = (req, res) => {
  const { id } = req.params;
  const query = `
    SELECT
      i.id, i.invoice_number, i.room_charges, i.extra_services_charges, i.discount, i.gst_amount, i.total_amount, i.payment_mode, i.invoice_date,
      b.id AS booking_internal_id, b.booking_id, b.check_in_date, b.expected_check_out_date, b.actual_check_out_date, b.number_of_guests, b.advance_payment, b.status AS booking_status,
      r.id AS room_internal_id, r.room_number, r.room_type, r.floor, r.base_price, r.status AS room_status,
      g.id AS guest_internal_id, g.full_name AS guest_name, g.phone_number AS guest_phone, g.email AS guest_email, g.id_type AS guest_id_type, g.id_number AS guest_id_number, g.address AS guest_address
    FROM invoices i
    JOIN bookings b ON i.booking_id = b.id
    JOIN rooms r ON b.room_id = r.id
    JOIN guests g ON b.guest_id = g.id
    WHERE i.id = ?;
  `;
  db.get(query, [id], (err, invoice) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found.' });
    }
    res.json(invoice);
  });
};

// Get completed bookings that do not yet have an invoice
const getCompletedBookingsWithoutInvoice = (req, res) => {
  const query = `
    SELECT
      b.id, b.booking_id, b.check_in_date, b.actual_check_out_date,
      r.room_number, r.room_type, r.base_price,
      g.full_name AS guest_name
    FROM bookings b
    JOIN rooms r ON b.room_id = r.id
    JOIN guests g ON b.guest_id = g.id
    LEFT JOIN invoices i ON b.id = i.booking_id
    WHERE b.status = 'Completed' AND i.id IS NULL
    ORDER BY b.actual_check_out_date DESC;
  `;
  db.all(query, [], (err, bookings) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.json(bookings);
  });
};


module.exports = {
  addInvoice,
  getAllInvoices,
  getInvoiceById,
  getCompletedBookingsWithoutInvoice,
};