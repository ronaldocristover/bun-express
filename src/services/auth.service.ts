import jwt from 'jsonwebtoken';
import { prisma } from '@config/database';
import { AppError } from '@middlewares/error.middleware';
import { env } from '@config/env';
import { logger } from '@utils/logger';
import { comparePassword } from '@utils/password.helper';
import { HTTP_STATUS, ERROR_CODES } from '@utils/constants';
import { CreateUserDto, LoginDto, AuthResponse } from '@types/index';

export class AuthService {
  async register(data: CreateUserDto): Promise<AuthResponse> {
    try {
      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser) {
        throw new AppError('User already exists', HTTP_STATUS.CONFLICT, ERROR_CODES.USER_EXISTS);
      }

      // Create user (password hashing should be done in user service)
      // For now, we'll create a simple implementation
      const { UserService } = await import('@services/user.service');
      const userService = new UserService();
      const user = await userService.createUser(data);

      const token = this.generateToken(user.id, user.email);

      logger.info(`User registered: ${user.id}`);

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      };
    } catch (error) {
      logger.error('Registration error:', error);
      throw error;
    }
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        throw new AppError('Invalid credentials', HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.INVALID_CREDENTIALS);
      }

      const isPasswordValid = await comparePassword(password, user.password);

      if (!isPasswordValid) {
        throw new AppError('Invalid credentials', HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.INVALID_CREDENTIALS);
      }

      const token = this.generateToken(user.id, user.email);

      logger.info(`User logged in: ${user.id}`);

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      };
    } catch (error) {
      logger.error('Login error:', error);
      throw error;
    }
  }

  async verifyToken(token: string): Promise<any> {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      return decoded;
    } catch (error) {
      throw new AppError('Invalid token', HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.INVALID_TOKEN);
    }
  }

  private generateToken(userId: string, email: string): string {
    return jwt.sign(
      { userId, email },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );
  }
}