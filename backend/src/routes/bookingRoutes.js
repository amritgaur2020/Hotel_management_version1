const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const bookingController = require('../controllers/bookingController');

// Get all bookings
router.get('/', authenticateToken, bookingController.getAllBookings);

// Get active bookings
router.get('/active', authenticateToken, bookingController.getActiveBookings);

// Get booking by ID
router.get('/:id', authenticateToken, bookingController.getBookingById);

// Create new booking (check-in)
router.post('/check-in', authenticateToken, bookingController.checkIn);

// Check-out booking
router.post('/:id/checkout', authenticateToken, bookingController.checkOut);

// Cancel booking
router.delete('/:id', authenticateToken, bookingController.cancelBooking);

module.exports = router;
