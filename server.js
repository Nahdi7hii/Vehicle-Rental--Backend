const path = require('path');
const fs = require('fs');

const rootEnvPath = path.resolve(__dirname, '.env');
const backendEnvPath = path.resolve(__dirname, 'backend', '.env');
require('dotenv').config({ path: fs.existsSync(rootEnvPath) ? rootEnvPath : backendEnvPath });

const express = require('express');
const { config, validateEnv } = require('./backend/config/env');
const { connectDB, disconnectDB } = require('./backend/config/db');
const { errorHandler } = require('./backend/middleware/errorMiddleware');

async function start() {
  try {
    validateEnv();
  } catch (error) {
    console.error(`Configuration error:\n${error.message}`);
    process.exit(1);
  }

  try {
    await connectDB(config.mongoUri);
  } catch (error) {
    console.error(`Could not connect to MongoDB:\n${error.message}`);
    try {
      await disconnectDB();
    } catch (disconnectError) {
      console.error(`MongoDB cleanup failed: ${disconnectError.message}`);
    }
    process.exit(1);
  }

  const app = require('./backend/app');
  const frontendDist = path.resolve(__dirname, 'frontend', 'dist');
  const indexFile = path.join(frontendDist, 'index.html');

  if (!fs.existsSync(indexFile)) {
    console.warn(`Frontend build not found at ${frontendDist}. Run "npm run build" from the repository root.`);
  }

  app.use(express.static(frontendDist));
  app.use((req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      return res.status(404).json({ success: false, message: 'Route not found' });
    }
    if (
      (req.method !== 'GET' && req.method !== 'HEAD') ||
      path.extname(req.path) ||
      !req.accepts('html')
    ) return next();
    if (!fs.existsSync(indexFile)) {
      return res.status(503).json({
        success: false,
        message: 'Frontend build is missing. Run npm run build from the repository root.',
      });
    }
    return res.sendFile(indexFile);
  });
  app.use(errorHandler);

  const server = app.listen(config.port, () => {
    console.log(`Server running in ${config.nodeEnv} mode on http://localhost:${config.port}`);
  });
  server.on('error', async (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${config.port} is already in use. Stop the existing service or configure PORT before starting.`);
    } else {
      console.error(`HTTP server failed: ${error.message}`);
    }
    try {
      await disconnectDB();
    } catch (disconnectError) {
      console.error(`MongoDB cleanup failed: ${disconnectError.message}`);
    }
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received, shutting down...`);
    const forceTimer = setTimeout(() => process.exit(1), 10000);
    forceTimer.unref();
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
    process.exit(0);
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
    shutdown('unhandledRejection');
  });
}

start().catch((error) => {
  console.error(`Server startup failed: ${error.message}`);
  process.exit(1);
});
