const bcrypt = require('bcryptjs');
const config = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@eventhub.com').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin1234';
  const name = process.env.ADMIN_NAME || 'EventHub Admin';

  await connectDB(config.mongodbUri);

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = 'admin';
    existing.passwordHash = await bcrypt.hash(password, 10);
    await existing.save();
    console.log(`Updated existing user '${email}' to admin.`);
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    await User.create({ name, email, passwordHash, role: 'admin' });
    console.log(`Created admin user '${email}'.`);
  }

  await disconnectDB();
}

seedAdmin().catch(async (err) => {
  console.error('Failed to seed admin:', err);
  await disconnectDB();
  process.exit(1);
});
