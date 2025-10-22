import app from './app';
import { logger } from '@utils/logger';
import { connectDatabase, disconnectDatabase } from '@config/database';
import { connectRedis, disconnectRedis } from '@config/redis';
import { env } from '@config/env';

const PORT = parseInt(env.PORT) || 3000;

let server: any;

async function startServer() {
  try {
    // Connect to Database
    await connectDatabase();
    logger.info('✅ Database connected');

    // Connect to Redis (optional)
    const redisConnected = await connectRedis();
    if (redisConnected) {
      logger.info('✅ Redis connected');
    } else {
      logger.warn('⚠️ Redis not available - continuing without cache');
    }

    // Start Express Server
    server = app.listen(PORT, () => {
      logger.info(`🚀 Server is running on http://localhost:${PORT}`);
      logger.info(`📝 Environment: ${env.NODE_ENV}`);
    });
  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful Shutdown
async function gracefulShutdown(signal: string) {
  logger.info(`${signal} received, closing server gracefully...`);

  if (server) {
    server.close(async () => {
      logger.info('HTTP server closed');

      // Close database connections
      await disconnectDatabase();
      logger.info('Database disconnected');

      // Close Redis connection
      await disconnectRedis();
      logger.info('Redis disconnected');

      process.exit(0);
    });
  }

  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('unhandledRejection');
});

// Start the server
startServer();