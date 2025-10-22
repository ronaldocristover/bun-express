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
  return new Promise((resolve, reject) => {
    redis.on('connect', () => {
      logger.info('Redis connected successfully');
      resolve(true);
    });

    redis.on('error', (error) => {
      logger.error('Redis connection error:', error);
      reject(error);
    });
  });
}

export async function disconnectRedis() {
  await redis.quit();
}