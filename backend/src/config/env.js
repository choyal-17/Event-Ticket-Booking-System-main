const dotenv = require('dotenv');

dotenv.config();

const config = {
  port: Number(process.env.PORT) || 8000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eventhub',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};

module.exports = config;
