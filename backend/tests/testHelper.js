const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const config = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');

const TEST_MONGODB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/eventhub_test';

const app = createApp();

async function setupTestDB() {
  await connectDB(TEST_MONGODB_URI);
}

async function clearTestDB() {
  await Promise.all([
    Booking.deleteMany({}),
    Event.deleteMany({}),
    User.deleteMany({}),
  ]);
}

async function teardownTestDB() {
  await clearTestDB();
  await disconnectDB();
}

async function createTestUser({
  name = 'Test User',
  email = 'user@example.com',
  password = 'Password123',
  role = 'user',
} = {}) {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
  });
  const token = jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: '1h' }
  );
  return { user: user.toJSON(), token };
}

function futureDate(daysAhead = 7) {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(daysAgo = 2) {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

module.exports = {
  app,
  mongoose,
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  createTestUser,
  futureDate,
  pastDate,
};
