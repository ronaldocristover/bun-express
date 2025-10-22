import { prisma } from '@config/database';
import { cacheService } from '@cache/cache.service';
import { AppError } from '@middlewares/error.middleware';
import { hashPassword } from '@utils/password.helper';
import { logger } from '@utils/logger';
import { HTTP_STATUS, ERROR_CODES, CACHE_KEYS } from '@utils/constants';
import { CreateUserDto, UpdateUserDto, User } from '@types/index';

export class UserService {
  private cachePrefix = CACHE_KEYS.USER;

  async createUser(data: CreateUserDto): Promise<Omit<User, 'password'>> {
    try {
      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser) {
        throw new AppError('User already exists', HTTP_STATUS.CONFLICT, ERROR_CODES.USER_EXISTS);
      }

      // Hash password
      const hashedPassword = await hashPassword(data.password);

      // Create user
      const user = await prisma.user.create({
        data: {
          ...data,
          password: hashedPassword,
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      // Cache user
      await cacheService.set(`${this.cachePrefix}${user.id}`, user, 3600);

      logger.info(`User created: ${user.id}`);
      return user;
    } catch (error) {
      logger.error('Error creating user:', error);

      // Handle Prisma errors specifically
      if (error && typeof error === 'object' && 'code' in error) {
        const prismaError = error as { code: string; message: string };

        if (prismaError.code === 'P2021') {
          logger.error('Database table does not exist:', prismaError.message);
          throw new AppError('Database configuration error', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_TABLE_NOT_FOUND');
        }

        if (prismaError.code.startsWith('P')) {
          logger.error('Prisma database error:', { code: prismaError.code, message: prismaError.message });
          throw new AppError('Database operation failed', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_ERROR');
        }
      }

      throw error;
    }
  }

  async getUsers(page: number, limit: number, search?: string): Promise<{ users: User[]; total: number }> {
    try {
      const skip = (page - 1) * limit;

      const where = search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {};

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: limit,
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.user.count({ where }),
      ]);

      return { users, total };
    } catch (error) {
      logger.error('Error fetching users:', error);

      // Handle Prisma errors specifically
      if (error && typeof error === 'object' && 'code' in error) {
        const prismaError = error as { code: string; message: string };

        if (prismaError.code === 'P2021') {
          logger.error('Database table does not exist:', prismaError.message);
          throw new AppError('Database configuration error', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_TABLE_NOT_FOUND');
        }

        if (prismaError.code.startsWith('P')) {
          logger.error('Prisma database error:', { code: prismaError.code, message: prismaError.message });
          throw new AppError('Database operation failed', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_ERROR');
        }
      }

      throw error;
    }
  }

  async getUserById(id: string): Promise<User | null> {
    try {
      // Try cache first
      const cached = await cacheService.get<User>(`${this.cachePrefix}${id}`);
      if (cached) {
        logger.info(`User ${id} fetched from cache`);
        return cached;
      }

      // Fetch from database
      const user = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (user) {
        // Cache user
        await cacheService.set(`${this.cachePrefix}${id}`, user, 3600);
      }

      return user;
    } catch (error) {
      logger.error('Error fetching user:', error);

      // Handle Prisma errors specifically
      if (error && typeof error === 'object' && 'code' in error) {
        const prismaError = error as { code: string; message: string };

        if (prismaError.code === 'P2021') {
          logger.error('Database table does not exist:', prismaError.message);
          throw new AppError('Database configuration error', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_TABLE_NOT_FOUND');
        }

        if (prismaError.code.startsWith('P')) {
          logger.error('Prisma database error:', { code: prismaError.code, message: prismaError.message });
          throw new AppError('Database operation failed', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_ERROR');
        }
      }

      throw error;
    }
  }

  async updateUser(id: string, data: UpdateUserDto): Promise<User> {
    try {
      // Hash password if provided
      if (data.password) {
        data.password = await hashPassword(data.password);
      }

      const user = await prisma.user.update({
        where: { id },
        data,
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      // Invalidate cache
      await cacheService.del(`${this.cachePrefix}${id}`);

      logger.info(`User updated: ${id}`);
      return user;
    } catch (error) {
      logger.error('Error updating user:', error);

      // Handle Prisma errors specifically
      if (error && typeof error === 'object' && 'code' in error) {
        const prismaError = error as { code: string; message: string };

        if (prismaError.code === 'P2021') {
          logger.error('Database table does not exist:', prismaError.message);
          throw new AppError('Database configuration error', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_TABLE_NOT_FOUND');
        }

        if (prismaError.code.startsWith('P')) {
          logger.error('Prisma database error:', { code: prismaError.code, message: prismaError.message });
          throw new AppError('Database operation failed', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_ERROR');
        }
      }

      throw error;
    }
  }

  async deleteUser(id: string): Promise<void> {
    try {
      await prisma.user.delete({
        where: { id },
      });

      // Invalidate cache
      await cacheService.del(`${this.cachePrefix}${id}`);

      logger.info(`User deleted: ${id}`);
    } catch (error) {
      logger.error('Error deleting user:', error);

      // Handle Prisma errors specifically
      if (error && typeof error === 'object' && 'code' in error) {
        const prismaError = error as { code: string; message: string };

        if (prismaError.code === 'P2021') {
          logger.error('Database table does not exist:', prismaError.message);
          throw new AppError('Database configuration error', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_TABLE_NOT_FOUND');
        }

        if (prismaError.code.startsWith('P')) {
          logger.error('Prisma database error:', { code: prismaError.code, message: prismaError.message });
          throw new AppError('Database operation failed', HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_ERROR');
        }
      }

      throw error;
    }
  }
}