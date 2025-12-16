const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const settingsController = require('../controllers/settingsController');

// Get hotel settings
router.get('/hotel', authenticateToken, settingsController.getHotelSettings);

// Update hotel settings
router.put('/hotel', authenticateToken, settingsController.updateHotelSettings);

module.exports = router;
