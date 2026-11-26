const http = require('http');
const { env } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');

let server = null;
let isShuttingDown = false;

async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      console.log('HTTP server closed');
    }

    await disconnectDB();
    console.log('MongoDB connection closed');
    clearTimeout(forceExitTimer);
    process.exit(exitCode);
  } catch (error) {
    console.error('Error during shutdown:', error.message);
    clearTimeout(forceExitTimer);
    process.exit(1);
  }
}

async function startServer() {
  try {
    // Establish database connectivity before accepting HTTP requests
    await connectDB(env.mongoUri);

    server = http.createServer(app);
    server.listen(env.port, () => {
      console.log(`\nSwaply API server running on port ${env.port} (${env.nodeEnv})`);
      console.log(`Health check: http://localhost:${env.port}/api/v1/health\n`);
    });
  } catch (error) {
    console.error('Failed to start Swaply API server:', error.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error('Unhandled Promise Rejection:', message);
  shutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error.message);
  shutdown('uncaughtException', 1);
});

startServer();
