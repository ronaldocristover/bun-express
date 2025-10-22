import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';
import { env } from '@config/env';
import { ERROR_CODES, HTTP_STATUS } from '@utils/constants';
import { JwtPayload } from '@types/index';

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      throw new AppError('Authentication required', HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED);
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid token', HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.INVALID_TOKEN));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new AppError('Token expired', HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.TOKEN_EXPIRED));
    } else {
      next(error);
    }
  }
};