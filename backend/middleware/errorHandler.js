const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const config = require('../config/env');

function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  // Mongoose invalid ObjectId
  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}".`;
  }

  // Mongoose schema validation error
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    const fields = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = fields[0]?.message || 'Validation error.';
    details = fields;
  }

  // MongoDB duplicate key error
  if (err && err.code === 11000) {
    statusCode = 409;
    const keyNames = Object.keys(err.keyPattern || {});
    if (keyNames.includes('email')) {
      message = 'An account with this email already exists.';
    } else if (keyNames.includes('projectId') && keyNames.includes('freelancerId')) {
      message = 'You have already submitted a proposal for this project.';
    } else if (keyNames.includes('projectId') && keyNames.includes('clientId')) {
      message = 'You have already submitted a review for this project.';
    } else {
      message = 'A record with these details already exists.';
    }
  }

  if (statusCode === 500 && config.nodeEnv === 'production') {
    message = 'Something went wrong. Please try again later.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(config.nodeEnv !== 'production' && statusCode === 500 ? { stack: err.stack } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
