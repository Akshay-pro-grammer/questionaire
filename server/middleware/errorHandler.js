/**
 * Error Handler Middleware
 * Centralized error handling with custom error classes
 */

/**
 * Application Error base class
 */
export class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.isOperational = true;
    }
}

/**
 * Not Found Error (404)
 */
export class NotFoundError extends AppError {
    constructor(resource = 'Resource') {
        super(`${resource} not found`, 404);
        this.name = 'NotFoundError';
    }
}

/**
 * Conflict Error (409)
 */
export class ConflictError extends AppError {
    constructor(message = 'Resource already exists') {
        super(message, 409);
        this.name = 'ConflictError';
    }
}

/**
 * Bad Request Error (400)
 */
export class BadRequestError extends AppError {
    constructor(message = 'Bad request') {
        super(message, 400);
        this.name = 'BadRequestError';
    }
}

/**
 * Handle SQLite constraint errors
 */
function handleSqliteError(error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return new ConflictError('A record with this value already exists');
    }
    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
        return new BadRequestError('Referenced resource does not exist');
    }
    return null;
}

/**
 * Error handler middleware
 */
export function errorHandler(err, req, res, next) {
    // Log error for debugging
    console.error(`[${new Date().toISOString()}] Error:`, {
        name: err.name,
        message: err.message,
        statusCode: err.statusCode,
        stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
    });

    // Handle SQLite errors
    const sqliteError = handleSqliteError(err);
    if (sqliteError) {
        return res.status(sqliteError.statusCode).json({
            error: sqliteError.message,
        });
    }

    // Handle operational errors
    if (err.isOperational) {
        return res.status(err.statusCode).json({
            error: err.message,
        });
    }

    // Handle validation errors from middleware
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            error: err.message,
            field: err.field,
        });
    }

    // Unknown error - return generic message
    res.status(500).json({
        error: process.env.NODE_ENV === 'production'
            ? 'Internal server error'
            : err.message,
    });
}

/**
 * Not found handler (404)
 */
export function notFoundHandler(req, res) {
    res.status(404).json({
        error: 'Endpoint not found',
        path: req.path,
    });
}

/**
 * Async handler wrapper - catches errors in async route handlers
 */
export function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}

export default {
    AppError,
    NotFoundError,
    ConflictError,
    BadRequestError,
    errorHandler,
    notFoundHandler,
    asyncHandler,
};
