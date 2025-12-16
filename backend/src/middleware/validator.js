const { body, param, validationResult } = require('express-validator');

// Validation rules
const validationRules = {
    // Guest validation
    createGuest: [
        body('first_name').trim().notEmpty().withMessage('First name is required'),
        body('last_name').trim().notEmpty().withMessage('Last name is required'),
        body('email').isEmail().withMessage('Valid email is required'),
        body('phone').matches(/^[0-9+\-\s()]+$/).withMessage('Valid phone number is required'),
        body('id_proof_type').optional().isIn(['Passport', 'Driving License', 'Aadhar Card', 'Voter ID'])
    ],
    
    // Room validation
    createRoom: [
        body('room_number').trim().notEmpty().withMessage('Room number is required'),
        body('room_type').isIn(['Single', 'Double', 'Suite', 'Deluxe']).withMessage('Invalid room type'),
        body('price_per_night').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
        body('max_occupancy').isInt({ min: 1 }).withMessage('Max occupancy must be at least 1'),
        body('status').isIn(['Available', 'Occupied', 'Maintenance']).withMessage('Invalid status')
    ],
    
    // Booking validation
    createBooking: [
        body('guest_id').isInt().withMessage('Valid guest ID is required'),
        body('room_id').isInt().withMessage('Valid room ID is required'),
        body('check_in_date').isISO8601().withMessage('Valid check-in date is required'),
        body('expected_check_out_date').isISO8601().withMessage('Valid check-out date is required'),
        body('number_of_guests').isInt({ min: 1 }).withMessage('Number of guests must be at least 1'),
        body('advance_payment').optional().isFloat({ min: 0 }).withMessage('Advance payment must be positive')
    ],
    
    // Login validation
    login: [
        body('username').trim().notEmpty().withMessage('Username is required'),
        body('password').notEmpty().withMessage('Password is required')
    ],
    
    // ID parameter validation
    validateId: [
        param('id').isInt().withMessage('Invalid ID parameter')
    ]
};

// Validation error handler
const validate = (req, res, next) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation error',
            errors: errors.array().map(err => ({
                field: err.param,
                message: err.msg
            }))
        });
    }
    
    next();
};

module.exports = { validationRules, validate };
