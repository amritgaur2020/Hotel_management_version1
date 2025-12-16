// Custom error class
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

// Global error handler middleware
const errorHandler = (err, req, res, next) => {
    let { statusCode, message } = err;
    
    // Default to 500 if no status code
    statusCode = statusCode || 500;
    
    // Log error for debugging
    console.error('ERROR 💥:', {
        message: err.message,
        stack: err.stack,
        statusCode,
        timestamp: new Date().toISOString()
    });
    
    // Development vs Production error response
    const response = {
        success: false,
        message: statusCode === 500 ? 'Internal server error' : message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    };
    
    res.status(statusCode).json(response);
};

// Async error wrapper
const catchAsync = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

module.exports = { AppError, errorHandler, catchAsync };
