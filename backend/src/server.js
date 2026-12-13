const config = require('./config/env');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');

async function startServer() {
  await connectDB(config.mongodbUri);
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`EventHub MERN API running on http://127.0.0.1:${config.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
