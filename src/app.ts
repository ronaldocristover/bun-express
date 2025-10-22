import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import routes from './routes';
import errorHandler from './middlewares/error.middleware';
import requestIdMiddleware from './middlewares/request-id.middleware';
import loggerMiddleware from './middlewares/logger.middleware';
import rateLimitMiddleware from './middlewares/rate-limit.middleware';

const app: Application = express();

// Security & Performance Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request Tracking & Logging
app.use(requestIdMiddleware);
app.use(loggerMiddleware);

// Rate Limiting
app.use(rateLimitMiddleware);

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use('/api', routes);

// 404 Handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found',
    },
  });
});

// Error Handler (must be last)
app.use(errorHandler);

export default app;