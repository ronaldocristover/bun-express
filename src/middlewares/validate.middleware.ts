import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { ResponseHelper } from '@utils/response.helper';
import { HTTP_STATUS, ERROR_CODES } from '@utils/constants';

export const validate = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const messages = error.errors.map((err) => ({
          path: err.path.join('.'),
          message: err.message,
        }));

        return ResponseHelper.error(
          res,
          'Validation failed',
          ERROR_CODES.VALIDATION_ERROR,
          HTTP_STATUS.BAD_REQUEST
        );
      }
      next(error);
    }
  };
};