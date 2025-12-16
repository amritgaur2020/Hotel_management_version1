const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');
const { authenticateToken, authorizeRole } = require('../middleware/authMiddleware');

// All invoice routes require authentication
router.use(authenticateToken);

// Get all invoices (Admin and Receptionist)
router.get('/', authorizeRole(['Admin', 'Receptionist']), invoiceController.getAllInvoices);

// Get a single invoice by ID (Admin and Receptionist)
router.get('/:id', authorizeRole(['Admin', 'Receptionist']), invoiceController.getInvoiceById);

// Add a new invoice (Admin and Receptionist)
router.post('/', authorizeRole(['Admin', 'Receptionist']), invoiceController.addInvoice);

// Get completed bookings that do not yet have an invoice (Admin and Receptionist)
router.get('/pending-invoices', authorizeRole(['Admin', 'Receptionist']), invoiceController.getCompletedBookingsWithoutInvoice);

module.exports = router;