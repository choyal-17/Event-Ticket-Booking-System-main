const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const { AppError } = require('../utils/errors');

/**
 * Middleware that verifies the Bearer JWT and attaches the authenticated user to req.user.
 */
async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication credentials were not provided.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'Authentication credentials were not provided.');
    }

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw new AppError(401, 'Invalid or expired authentication token.');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new AppError(401, 'Authenticated user no longer exists.');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Middleware that restricts route access to users with the 'admin' role.
 */
function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError(403, 'Admin privileges are required to perform this action.'));
  }
  return next();
}

module.exports = { authenticate, requireAdmin };
