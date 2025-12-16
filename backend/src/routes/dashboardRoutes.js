const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateToken, authorizeRole } = require('../middleware/authMiddleware');

// All dashboard routes require authentication
router.use(authenticateToken);

// Get dashboard summary data (Admin and Receptionist)
router.get('/summary', authorizeRole(['Admin', 'Receptionist']), dashboardController.getDashboardSummary);

// Get upcoming bookings (Admin and Receptionist)
router.get('/upcoming-bookings', authorizeRole(['Admin', 'Receptionist']), dashboardController.getUpcomingBookings);

module.exports = router;