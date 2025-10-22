import { describe, test, expect, beforeEach, mock } from 'bun:test';
import { UserService } from '@services/user.service';
import { AppError } from '@middlewares/error.middleware';

// Mock dependencies
mock.module('@config/database', () => ({
  prisma: {
    user: {
      findUnique: mock(),
      create: mock(),
      findMany: mock(),
      count: mock(),
      update: mock(),
      delete: mock(),
    },
    $connect: mock(),
    $disconnect: mock(),
  },
}));

mock.module('@cache/cache.service', () => ({
  cacheService: {
    get: mock(),
    set: mock(),
    del: mock(),
  },
}));

describe('UserService', () => {
  let userService: UserService;

  beforeEach(() => {
    userService = new UserService();
  });

  describe('createUser', () => {
    test('should create a user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'SecurePass123!',
      };

      const expectedUser = {
        id: 'user-id',
        email: userData.email,
        name: userData.name,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const { prisma } = await import('@config/database');
      (prisma.user.findUnique as any).mockResolvedValue(null);
      (prisma.user.create as any).mockResolvedValue(expectedUser);

      const { cacheService } = await import('@cache/cache.service');
      (cacheService.set as any).mockResolvedValue(undefined);

      const user = await userService.createUser(userData);

      expect(user).toEqual(expectedUser);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: userData.email },
      });
    });

    test('should throw error if user already exists', async () => {
      const userData = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'SecurePass123!',
      };

      const { prisma } = await import('@config/database');
      (prisma.user.findUnique as any).mockResolvedValue({ id: 'existing-user' });

      expect(userService.createUser(userData)).rejects.toThrow(AppError);
    });
  });

  describe('getUserById', () => {
    test('should get user by id', async () => {
      const userId = 'user-id';
      const expectedUser = {
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const { cacheService } = await import('@cache/cache.service');
      (cacheService.get as any).mockResolvedValue(null);

      const { prisma } = await import('@config/database');
      (prisma.user.findUnique as any).mockResolvedValue(expectedUser);

      const user = await userService.getUserById(userId);

      expect(user).toEqual(expectedUser);
      expect(cacheService.set).toHaveBeenCalledWith(
        `user:${userId}`,
        expectedUser,
        3600
      );
    });

    test('should return cached user if available', async () => {
      const userId = 'user-id';
      const cachedUser = {
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const { cacheService } = await import('@cache/cache.service');
      (cacheService.get as any).mockResolvedValue(cachedUser);

      const user = await userService.getUserById(userId);

      expect(user).toEqual(cachedUser);
    });
  });
});