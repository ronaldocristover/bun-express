import { redis } from '@config/redis';
import { logger } from '@utils/logger';
import { CACHE_TTL } from '@utils/constants';

export class CacheService {
  private ttl: number;

  constructor(ttl: number = CACHE_TTL.DEFAULT) {
    this.ttl = ttl;
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Cache get error:', error);
      return null;
    }
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    try {
      const expiry = ttl || this.ttl;
      await redis.setex(key, expiry, JSON.stringify(value));
    } catch (error) {
      logger.error('Cache set error:', error);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await redis.del(key);
    } catch (error) {
      logger.error('Cache delete error:', error);
    }
  }

  async delPattern(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.error('Cache delete pattern error:', error);
    }
  }
}

export const cacheService = new CacheService();