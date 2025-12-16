const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');
const { authenticateToken } = require('../middleware/authMiddleware');

// Get all billings
router.get('/', authenticateToken, billingController.getAllBillings);

// Get billing by ID
router.get('/:id', authenticateToken, billingController.getBillingById);

// Collect remaining payment
router.post('/:billing_id/collect-payment', authenticateToken, billingController.collectPayment);

// Update payment status
router.patch('/:id/payment-status', authenticateToken, billingController.updatePaymentStatus);

// Generate invoice
router.post('/invoice', authenticateToken, billingController.generateInvoice);

// Fix old billing records (utility endpoint)
router.post('/fix-old-billings', authenticateToken, billingController.fixOldBillings);

module.exports = router;
