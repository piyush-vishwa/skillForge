import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

// 404 handler for unknown routes (register after all real routes).
export const notFoundHandler = (req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

const DUPLICATE_MESSAGES = {
  email: 'An account with this email already exists',
  name: 'An item with this name already exists',
};

// Central error handler. Every error response uses the same shape:
// { success: false, message, errors?, code? }
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let status = 500;
  let message = 'Internal server error';
  let errors;
  let code;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    if (Array.isArray(err.details)) errors = err.details;
    else if (err.details && err.details.code) code = err.details.code;
  } else if (err.name === 'ValidationError' && err.errors) {
    // Mongoose schema validation
    status = 422;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors[0]?.message || 'Validation failed';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path || 'value'}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {}).find((k) => k !== 'user');
    message = DUPLICATE_MESSAGES[field] || 'This item already exists';
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Token expired';
    code = 'TOKEN_EXPIRED';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
    status = 401;
    message = 'Invalid token';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body contains invalid JSON';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  } else if (!env.isProduction && err.message) {
    message = err.message;
  }

  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  if (code) body.code = code;
  if (!env.isProduction && status >= 500 && err.stack) body.stack = err.stack;

  res.status(status).json(body);
};