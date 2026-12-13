const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const { AppError } = require('../utils/errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Register a new standard user account.
 */
async function registerUser({ name, email, password }) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanName) {
    throw new AppError(422, 'Name is required.');
  }
  if (cleanName.length > 100) {
    throw new AppError(422, 'Name must not exceed 100 characters.');
  }
  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    throw new AppError(422, 'Please provide a valid email address.');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError(422, 'Password must be at least 8 characters long.');
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    throw new AppError(422, 'Password must contain at least one letter and one digit.');
  }

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    throw new AppError(409, 'Email is already registered.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    role: 'user',
  });

  return user.toJSON();
}

/**
 * Authenticate a user by email and password and issue a signed JWT.
 */
async function loginUser({ email, password }) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!cleanEmail || typeof password !== 'string' || !password) {
    throw new AppError(422, 'Email and password are required.');
  }

  const user = await User.findOne({ email: cleanEmail });
  if (!user) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const token = jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  return {
    access_token: token,
    token_type: 'bearer',
    user: user.toJSON(),
  };
}

module.exports = { registerUser, loginUser };
