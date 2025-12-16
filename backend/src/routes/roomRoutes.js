const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const roomController = require('../controllers/roomController');

// Get all rooms
router.get('/', authenticateToken, roomController.getAllRooms);

// Get available rooms
router.get('/available', authenticateToken, roomController.getAvailableRooms);

// Get room by ID
router.get('/:id', authenticateToken, roomController.getRoomById);

// Create new room
router.post('/', authenticateToken, roomController.createRoom);

// Update room
router.put('/:id', authenticateToken, roomController.updateRoom);

// Delete room
router.delete('/:id', authenticateToken, roomController.deleteRoom);

module.exports = router;
