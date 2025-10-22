import { Request, Response, NextFunction } from 'express';
import { logger } from '@utils/logger';

export class AppError extends Error {
  statusCode: number;
  code: string;
  isOperational: boolean;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export default function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  const isOperational = (err as AppError).isOperational || false;
  const statusCode = (err as AppError).statusCode || 500;
  const code = (err as AppError).code || 'INTERNAL_SERVER_ERROR';

  // Log error
  logger.error({
    requestId: req.id,
    error: err.message,
    stack: err.stack,
    code,
    statusCode,
  });

  // Don't leak error details in production
  const message =
    process.env.NODE_ENV === 'production' && !isOperational
      ? 'Internal server error'
      : err.message;

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      requestId: req.id,
    },
    timestamp: new Date().toISOString(),
  });
}