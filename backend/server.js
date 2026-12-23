const { config, validateEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

async function start() {
  try {
    validateEnv();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  try {
    await connectDB(config.mongoUri);
  } catch (error) {
    console.error(`Could not connect to MongoDB: ${error.message}`);
    process.exit(1);
  }

  // Imported after env validation so modules read a valid config.
  const app = require('./app');
  const server = app.listen(config.port, () => {
    console.log(`Server running in ${config.nodeEnv} mode on http://localhost:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
    shutdown('unhandledRejection');
  });
}

start();
