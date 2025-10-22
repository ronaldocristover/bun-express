import rateLimit from 'express-rate-limit';
import { env } from '@config/env';
import { HTTP_STATUS, ERROR_CODES } from '@utils/constants';

export default rateLimit({
  windowMs: parseInt(env.RATE_LIMIT_WINDOW_MS), // 15 minutes default
  max: parseInt(env.RATE_LIMIT_MAX_REQUESTS), // Limit each IP to 100 requests per windowMs default
  message: {
    success: false,
    error: {
      code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      message: 'Too many requests, please try again later',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});