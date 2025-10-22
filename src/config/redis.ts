import Redis from 'ioredis';
import { env } from './env';
import { logger } from '@utils/logger';

export const redis = new Redis({
  host: env.REDIS_HOST,
  port: Number(env.REDIS_PORT),
  password: env.REDIS_PASSWORD,
  maxRetriesPerRequest: 3,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

export async function connectRedis() {
  return new Promise((resolve) => {
    let hasResolved = false;

    redis.on('connect', () => {
      if (!hasResolved) {
        hasResolved = true;
        logger.info('Redis connected successfully');
        resolve(true);
      }
    });

    redis.on('error', (error) => {
      logger.error('Redis connection error:', error);
      if (!hasResolved) {
        hasResolved = true;
        // Don't reject the promise, just resolve with false so server can start
        logger.warn('Server will continue without Redis cache');
        resolve(false);
      }
    });

    // Add timeout to prevent hanging
    setTimeout(() => {
      if (!hasResolved) {
        hasResolved = true;
        logger.warn('Redis connection timeout - server will continue without Redis cache');
        resolve(false);
      }
    }, 5000);
  });
}

export async function disconnectRedis() {
  await redis.quit();
}