const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const guestController = require('../controllers/guestController');

// Get all guests
router.get('/', authenticateToken, guestController.getAllGuests);

// Search guests
router.get('/search', authenticateToken, guestController.searchGuests);

// Get guest by ID
router.get('/:id', authenticateToken, guestController.getGuestById);

// Create new guest
router.post('/', authenticateToken, guestController.createGuest);

// Update guest
router.put('/:id', authenticateToken, guestController.updateGuest);

// Delete guest
router.delete('/:id', authenticateToken, guestController.deleteGuest);

module.exports = router;
