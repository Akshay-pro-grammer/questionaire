/**
 * Input Validation Middleware
 * Provides validation utilities for request data
 */

/**
 * Validation error class
 */
export class ValidationError extends Error {
    constructor(message, field = null) {
        super(message);
        this.name = 'ValidationError';
        this.field = field;
        this.statusCode = 400;
    }
}

/**
 * Validate that a string is not empty
 */
export function validateRequired(value, fieldName) {
    if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
        throw new ValidationError(`${fieldName} is required`, fieldName);
    }
    return typeof value === 'string' ? value.trim() : value;
}

/**
 * Validate URL format
 */
export function validateUrl(value, fieldName = 'URL') {
    const trimmed = validateRequired(value, fieldName);
    try {
        new URL(trimmed);
        return trimmed;
    } catch {
        throw new ValidationError(`Invalid ${fieldName} format`, fieldName);
    }
}

/**
 * Validate array of URLs
 */
export function validateUrlArray(value, fieldName = 'URLs') {
    if (!Array.isArray(value)) {
        throw new ValidationError(`${fieldName} must be an array`, fieldName);
    }
    if (value.length === 0) {
        throw new ValidationError(`${fieldName} array cannot be empty`, fieldName);
    }
    return value.map((url, index) => {
        try {
            return validateUrl(url, `${fieldName}[${index}]`);
        } catch (e) {
            throw new ValidationError(`Invalid URL at index ${index}: ${url}`, fieldName);
        }
    });
}

/**
 * Validate integer ID
 */
export function validateId(value, fieldName = 'ID') {
    const id = parseInt(value);
    if (isNaN(id) || id < 1) {
        throw new ValidationError(`Invalid ${fieldName}`, fieldName);
    }
    return id;
}

/**
 * Validate difficulty value
 */
export function validateDifficulty(value) {
    if (!value) return null;
    const valid = ['Easy', 'Medium', 'Hard'];
    const normalized = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    if (!valid.includes(normalized)) {
        throw new ValidationError(`Difficulty must be one of: ${valid.join(', ')}`, 'difficulty');
    }
    return normalized;
}

/**
 * Validate enum value
 */
export function validateEnum(value, allowed, fieldName) {
    if (!value) return null;
    if (!allowed.includes(value)) {
        throw new ValidationError(`${fieldName} must be one of: ${allowed.join(', ')}`, fieldName);
    }
    return value;
}

/**
 * Validate string max length
 */
export function validateMaxLength(value, maxLength, fieldName) {
    if (value && value.length > maxLength) {
        throw new ValidationError(`${fieldName} must be at most ${maxLength} characters`, fieldName);
    }
    return value;
}

/**
 * Validate positive integer
 */
export function validatePositiveInt(value, fieldName) {
    if (value === undefined || value === null || value === '') return null;
    const num = parseInt(value);
    if (isNaN(num) || num < 0) {
        throw new ValidationError(`${fieldName} must be a positive integer`, fieldName);
    }
    return num;
}

/**
 * Validate boolean
 */
export function validateBoolean(value, fieldName) {
    if (value === undefined || value === null) return null;
    if (typeof value === 'boolean') return value;
    if (value === 'true' || value === '1') return true;
    if (value === 'false' || value === '0') return false;
    throw new ValidationError(`${fieldName} must be a boolean`, fieldName);
}

/**
 * Create validation middleware
 */
export function validate(schema) {
    return (req, res, next) => {
        try {
            const validated = {};

            for (const [field, validator] of Object.entries(schema.body || {})) {
                validated[field] = validator(req.body[field], field);
            }

            for (const [field, validator] of Object.entries(schema.params || {})) {
                req.params[field] = validator(req.params[field], field);
            }

            for (const [field, validator] of Object.entries(schema.query || {})) {
                req.query[field] = validator(req.query[field], field);
            }

            req.validated = validated;
            next();
        } catch (error) {
            if (error instanceof ValidationError) {
                return res.status(400).json({
                    error: error.message,
                    field: error.field,
                });
            }
            next(error);
        }
    };
}

export default {
    ValidationError,
    validateRequired,
    validateUrl,
    validateUrlArray,
    validateId,
    validateDifficulty,
    validateEnum,
    validateMaxLength,
    validatePositiveInt,
    validateBoolean,
    validate,
};
