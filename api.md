# 🚀 API Boilerplate Complete Guide (Bun + Express + TypeScript)

This document defines the **standards, structure, and conventions** for building a **production-ready**, **scalable**, and **high-performance** REST API using **Express.js + Bun + TypeScript**.

---

## 🎯 Project Goals

- Create a **maintainable**, **scalable**, and **type-safe** REST API boilerplate
- Use **Bun** for ultra-fast development and runtime performance
- Follow modern best practices with **TypeScript**, **Express**, and **layered architecture**
- Support **high-load** applications with proper caching, monitoring, and error handling
- Enable **easy duplication** for multiple projects with consistent structure

---

## 📁 Folder Structure (Production-Ready Pattern)

```
📦 src/
├── app.ts                      # Express app setup (middleware, routes)
├── server.ts                   # Entry point (bootstrap + listen)
├── routes/                     # Route definitions (versioned)
│   ├── index.ts
│   ├── v1/
│   │   ├── index.ts
│   │   ├── user.route.ts
│   │   └── auth.route.ts
│   └── v2/
│       └── index.ts
├── controllers/                # Handle requests/responses
│   ├── user.controller.ts
│   ├── auth.controller.ts
│   └── health.controller.ts
├── services/                   # Business logic layer
│   ├── user.service.ts
│   └── auth.service.ts
├── models/                     # Database models (Prisma, Mongoose, etc.)
│   └── user.model.ts
├── middlewares/                # Auth, validation, error handling
│   ├── auth.middleware.ts
│   ├── error.middleware.ts
│   ├── request-id.middleware.ts
│   ├── logger.middleware.ts
│   └── rate-limit.middleware.ts
├── config/                     # Environment setup, DB connection
│   ├── env.ts
│   ├── database.ts
│   └── redis.ts
├── utils/                      # Logger, response helpers, constants
│   ├── logger.ts
│   ├── response.helper.ts
│   └── constants.ts
├── validations/                # Request validation schemas
│   ├── user.validation.ts
│   └── auth.validation.ts
├── types/                      # TypeScript type definitions
│   ├── express.d.ts
│   └── index.ts
├── queues/                     # Background job queues (optional)
│   └── email.queue.ts
└── cache/                      # Caching strategies
    └── cache.service.ts

📦 tests/
├── unit/                       # Unit tests for services
├── integration/                # API endpoint tests
└── e2e/                        # End-to-end tests

📦 Root Files
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── .eslintrc.json
├── .prettierrc
├── tsconfig.json
└── bun.lockb
```

---

## ⚙️ Naming & Code Conventions

### Files & Directories

- Use **kebab-case** for filenames: `user.service.ts`, `auth.controller.ts`
- Use **PascalCase** for classes and interfaces: `UserService`, `IUserRequest`
- Use **camelCase** for variables and functions: `getUserById`, `isAuthenticated`

### Imports

- Use absolute imports via `tsconfig.json` baseUrl:
  ```json
  {
    "compilerOptions": {
      "baseUrl": "src",
      "paths": {
        "@/*": ["*"],
        "@config/*": ["config/*"],
        "@middlewares/*": ["middlewares/*"],
        "@services/*": ["services/*"],
        "@controllers/*": ["controllers/*"],
        "@utils/*": ["utils/*"]
      }
    }
  }
  ```

### Code Style

- **2 spaces** for indentation
- **Single quotes** for strings
- **Trailing commas** in objects and arrays
- **Semicolons** required
- **Max line length**: 100 characters

---

## 🧩 Express Setup (Bun + TS)

### `src/app.ts`

```ts
import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import routes from "./routes";
import errorHandler from "./middlewares/error.middleware";
import requestIdMiddleware from "./middlewares/request-id.middleware";
import loggerMiddleware from "./middlewares/logger.middleware";
import rateLimitMiddleware from "./middlewares/rate-limit.middleware";

const app: Application = express();

// Security & Performance Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Request Tracking & Logging
app.use(requestIdMiddleware);
app.use(loggerMiddleware);

// Rate Limiting
app.use(rateLimitMiddleware);

// Health Check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use("/api", routes);

// 404 Handler
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
    },
  });
});

// Error Handler (must be last)
app.use(errorHandler);

export default app;
```

### `src/server.ts`

```ts
import app from "./app";
import { logger } from "./utils/logger";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { connectRedis, disconnectRedis } from "./config/redis";

const PORT = process.env.PORT || 3000;

let server: any;

async function startServer() {
  try {
    // Connect to Database
    await connectDatabase();
    logger.info("✅ Database connected");

    // Connect to Redis
    await connectRedis();
    logger.info("✅ Redis connected");

    // Start Express Server
    server = app.listen(PORT, () => {
      logger.info(`🚀 Server is running on http://localhost:${PORT}`);
      logger.info(`📝 Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    logger.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

// Graceful Shutdown
async function gracefulShutdown(signal: string) {
  logger.info(`${signal} received, closing server gracefully...`);

  if (server) {
    server.close(async () => {
      logger.info("HTTP server closed");

      // Close database connections
      await disconnectDatabase();
      logger.info("Database disconnected");

      // Close Redis connection
      await disconnectRedis();
      logger.info("Redis disconnected");

      process.exit(0);
    });
  }

  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
}

// Handle shutdown signals
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Handle uncaught errors
process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception:", error);
  gracefulShutdown("uncaughtException");
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", promise, "reason:", reason);
  gracefulShutdown("unhandledRejection");
});

// Start the server
startServer();
```

---

## 🧠 Layering Rules

| Layer          | Responsibility                                | Rules                                     |
| -------------- | --------------------------------------------- | ----------------------------------------- |
| **Route**      | Define endpoints, connect to controllers      | No business logic, only routing           |
| **Controller** | Parse request, validate data, call service    | Handle HTTP concerns, delegate to service |
| **Service**    | Handle business logic, orchestrate operations | Pure business logic, no HTTP knowledge    |
| **Model**      | Database schemas and persistence              | Data access only                          |
| **Middleware** | Authentication, validation, logging           | Reusable, composable functions            |
| **Validation** | Validate request bodies and queries           | Schema-based validation (Zod/Joi)         |

### Flow Example

```
Request → Middleware → Route → Controller → Service → Model → Database
                                                    ↓
Response ← Controller ← Service ← Model ← Database
```

---

## 🛡️ Middleware Implementation

### Request ID Middleware

```ts
// src/middlewares/request-id.middleware.ts
import { Request, Response, NextFunction } from "express";
import { v4 as uuidv4 } from "uuid";

export default function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  req.id = (req.headers["x-request-id"] as string) || uuidv4();
  res.setHeader("X-Request-ID", req.id);
  next();
}
```

### Logger Middleware

```ts
// src/middlewares/logger.middleware.ts
import { Request, Response, NextFunction } from "express";
import { logger } from "@/utils/logger";

export default function loggerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info({
      requestId: req.id,
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.headers["user-agent"],
    });
  });

  next();
}
```

### Rate Limit Middleware

```ts
// src/middlewares/rate-limit.middleware.ts
import rateLimit from "express-rate-limit";

export default rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests, please try again later",
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});
```

### Error Handler Middleware

```ts
// src/middlewares/error.middleware.ts
import { Request, Response, NextFunction } from "express";
import { logger } from "@/utils/logger";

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
  const code = (err as AppError).code || "INTERNAL_SERVER_ERROR";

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
    process.env.NODE_ENV === "production" && !isOperational
      ? "Internal server error"
      : err.message;

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      requestId: req.id,
    },
  });
}
```

---

## 🔧 Configuration Files

### Database Configuration

```ts
// src/config/database.ts
import { PrismaClient } from "@prisma/client";
import { logger } from "@/utils/logger";

export const prisma = new PrismaClient({
  log:
    process.env.NODE_ENV === "development"
      ? ["query", "error", "warn"]
      : ["error"],
});

export async function connectDatabase() {
  try {
    await prisma.$connect();
    logger.info("Database connected successfully");
  } catch (error) {
    logger.error("Database connection failed:", error);
    throw error;
  }
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
}
```

### Redis Configuration

```ts
// src/config/redis.ts
import Redis from "ioredis";
import { logger } from "@/utils/logger";

export const redis = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: 3,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

export async function connectRedis() {
  return new Promise((resolve, reject) => {
    redis.on("connect", () => {
      logger.info("Redis connected successfully");
      resolve(true);
    });

    redis.on("error", (error) => {
      logger.error("Redis connection error:", error);
      reject(error);
    });
  });
}

export async function disconnectRedis() {
  await redis.quit();
}
```

### Environment Configuration

```ts
// src/config/env.ts
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.string().default("3000"),
  DATABASE_URL: z.string(),
  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z.string().default("6379"),
  JWT_SECRET: z.string(),
  LOG_LEVEL: z.string().default("info"),
});

export const env = envSchema.parse(process.env);
```

---

## 📝 Logger Utility (Winston + Grafana Loki)

```ts
// src/utils/logger.ts
import winston from "winston";
import LokiTransport from "winston-loki";

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Custom format for console
const consoleFormat = printf(({ level, message, timestamp, ...metadata }) => {
  let msg = `${timestamp} [${level}]: ${message}`;

  if (Object.keys(metadata).length > 0) {
    msg += ` ${JSON.stringify(metadata)}`;
  }

  return msg;
});

// Create logger instance
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: combine(
    errors({ stack: true }),
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.json()
  ),
  defaultMeta: {
    service: process.env.SERVICE_NAME || "api-service",
    environment: process.env.NODE_ENV || "development",
  },
  transports: [
    // Console Transport (for development)
    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
        consoleFormat
      ),
    }),
  ],
});

// Add Loki transport for production
if (process.env.NODE_ENV === "production" && process.env.LOKI_HOST) {
  logger.add(
    new LokiTransport({
      host: process.env.LOKI_HOST,
      labels: {
        app: process.env.SERVICE_NAME || "api-service",
        environment: process.env.NODE_ENV || "production",
      },
      json: true,
      format: winston.format.json(),
      replaceTimestamp: true,
      onConnectionError: (err) => console.error("Loki connection error:", err),
    })
  );
}

// Add File transport for production (backup)
if (process.env.NODE_ENV === "production") {
  logger.add(
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );

  logger.add(
    new winston.transports.File({
      filename: "logs/combined.log",
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );
}

// Create log directory if it doesn't exist
if (process.env.NODE_ENV === "production") {
  import("fs").then((fs) => {
    if (!fs.existsSync("logs")) {
      fs.mkdirSync("logs");
    }
  });
}

// Helper functions for structured logging
export const logError = (message: string, error: Error, metadata?: any) => {
  logger.error(message, {
    error: {
      message: error.message,
      stack: error.stack,
      name: error.name,
    },
    ...metadata,
  });
};

export const logInfo = (message: string, metadata?: any) => {
  logger.info(message, metadata);
};

export const logWarning = (message: string, metadata?: any) => {
  logger.warn(message, metadata);
};

export const logDebug = (message: string, metadata?: any) => {
  logger.debug(message, metadata);
};
```

---

## 💾 Caching Strategy

```ts
// src/cache/cache.service.ts
import { redis } from "@/config/redis";
import { logger } from "@/utils/logger";

export class CacheService {
  private ttl: number;

  constructor(ttl: number = 3600) {
    this.ttl = ttl;
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error("Cache get error:", error);
      return null;
    }
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    try {
      const expiry = ttl || this.ttl;
      await redis.setex(key, expiry, JSON.stringify(value));
    } catch (error) {
      logger.error("Cache set error:", error);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await redis.del(key);
    } catch (error) {
      logger.error("Cache delete error:", error);
    }
  }

  async delPattern(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.error("Cache delete pattern error:", error);
    }
  }
}

export const cacheService = new CacheService();
```

---

## 📊 Response Helper

```ts
// src/utils/response.helper.ts
import { Response } from "express";

export class ResponseHelper {
  static success(
    res: Response,
    data: any,
    message: string = "Success",
    statusCode: number = 200
  ) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
    });
  }

  static error(
    res: Response,
    message: string,
    code: string = "ERROR",
    statusCode: number = 400
  ) {
    return res.status(statusCode).json({
      success: false,
      error: {
        code,
        message,
      },
      timestamp: new Date().toISOString(),
    });
  }

  static paginated(
    res: Response,
    data: any[],
    page: number,
    limit: number,
    total: number
  ) {
    return res.status(200).json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      timestamp: new Date().toISOString(),
    });
  }
}
```

---

## 🧰 Tooling & Dependencies

### Core Dependencies

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "compression": "^1.7.4",
    "dotenv": "^16.3.1",
    "zod": "^3.22.4",
    "ioredis": "^5.3.2",
    "@prisma/client": "^5.7.1",
    "pino": "^8.17.2",
    "pino-pretty": "^10.3.1",
    "express-rate-limit": "^7.1.5",
    "uuid": "^9.0.1",
    "bcrypt": "^5.1.1",
    "jsonwebtoken": "^9.0.2"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^20.10.6",
    "@types/cors": "^2.8.17",
    "@types/compression": "^1.7.5",
    "@types/uuid": "^9.0.7",
    "@types/bcrypt": "^5.0.2",
    "@types/jsonwebtoken": "^9.0.5",
    "typescript": "^5.3.3",
    "eslint": "^8.56.0",
    "prettier": "^3.1.1",
    "prisma": "^5.7.1",
    "bun-types": "latest"
  }
}
```

### Optional Dependencies (for advanced features)

```json
{
  "dependencies": {
    "bullmq": "^5.0.0", // Job queues
    "prom-client": "^15.1.0", // Prometheus metrics
    "winston": "^3.11.0", // Alternative logger
    "joi": "^17.11.0" // Alternative validation
  }
}
```

---

## 🧾 Environment Variables

### `.env.example`

```env
# Application
NODE_ENV=development
PORT=3000
API_VERSION=v1

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/dbname?connection_limit=20&pool_timeout=10

# Redis Cache
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_TTL=3600

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Logging
LOG_LEVEL=info

# Performance
MAX_BODY_SIZE=10mb
REQUEST_TIMEOUT=30000

# Database Pool
DB_POOL_MIN=5
DB_POOL_MAX=20

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:5173
```

---

## 🐳 Docker Configuration

### `Dockerfile`

```dockerfile
# Build stage
FROM oven/bun:1 as builder

WORKDIR /app

# Copy package files
COPY package.json bun.lockb ./

# Install dependencies
RUN bun install --frozen-lockfile --production

# Copy source code
COPY . .

# Generate Prisma client
RUN bunx prisma generate

# Build TypeScript
RUN bun run build

# Production stage
FROM oven/bun:1-slim

WORKDIR /app

# Copy built files and dependencies
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD bun run healthcheck.ts || exit 1

# Start application
CMD ["bun", "run", "dist/server.js"]
```

### `docker-compose.yml`

```yaml
version: "3.8"

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://postgres:password@postgres:5432/appdb
      - REDIS_HOST=redis
      - REDIS_PORT=6379
    depends_on:
      - postgres
      - redis
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  postgres:
    image: postgres:16-alpine
    environment:
      - POSTGRES_DB=appdb
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

### `.dockerignore`

```
node_modules
dist
.env
.env.*
.git
.gitignore
*.md
tests
coverage
.vscode
.idea
```

---

## ✅ Testing Strategy

### Test Structure

```
tests/
├── unit/
│   ├── services/
│   │   └── user.service.test.ts
│   └── utils/
│       └── logger.test.ts
├── integration/
│   ├── auth.test.ts
│   └── user.test.ts
└── e2e/
    └── full-flow.test.ts
```

### Example Unit Test

```ts
// tests/unit/services/user.service.test.ts
import { describe, test, expect, beforeEach, mock } from "bun:test";
import { UserService } from "@/services/user.service";

describe("UserService", () => {
  let userService: UserService;

  beforeEach(() => {
    userService = new UserService();
  });

  test("should create a user", async () => {
    const userData = {
      email: "test@example.com",
      name: "Test User",
    };

    const user = await userService.createUser(userData);

    expect(user).toBeDefined();
    expect(user.email).toBe(userData.email);
  });
});
```

### Example Integration Test

```ts
// tests/integration/auth.test.ts
import { describe, test, expect } from "bun:test";
import request from "supertest";
import app from "@/app";

describe("Auth Endpoints", () => {
  test("POST /api/v1/auth/register - should register a new user", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      email: "newuser@example.com",
      password: "SecurePass123!",
      name: "New User",
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty("token");
  });
});
```

---

## 📊 Monitoring & Observability

### Prometheus Metrics

```ts
// src/utils/metrics.ts
import promClient from "prom-client";

// Create a Registry
export const register = new promClient.Registry();

// Add default metrics
promClient.collectDefaultMetrics({ register });

// Custom metrics
export const httpRequestDuration = new promClient.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  registers: [register],
});

export const httpRequestTotal = new promClient.Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"],
  registers: [register],
});
```

### Metrics Endpoint

```ts
// Add to app.ts
import { register } from "@/utils/metrics";

app.get("/metrics", async (req, res) => {
  res.setHeader("Content-Type", register.contentType);
  const metrics = await register.metrics();
  res.send(metrics);
});
```

---

## 🚀 Deployment & Scripts

### `package.json` Scripts

```json
{
  "scripts": {
    "dev": "bun --watch src/server.ts",
    "build": "bun build src/server.ts --outdir=dist --target=bun",
    "start": "NODE_ENV=production bun run dist/server.js",
    "test": "bun test",
    "test:watch": "bun test --watch",
    "test:coverage": "bun test --coverage",
    "lint": "eslint src/**/*.ts",
    "lint:fix": "eslint src/**/*.ts --fix",
    "format": "prettier --write \"src/**/*.ts\"",
    "format:check": "prettier --check \"src/**/*.ts\"",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev",
    "prisma:studio": "prisma studio",
    "docker:build": "docker build -t api-boilerplate .",
    "docker:run": "docker-compose up -d",
    "docker:stop": "docker-compose down"
  }
}
```

---

## 🔒 Security Best Practices

1. **Environment Variables**: Never commit `.env` files
2. **Helmet.js**: Enabled by default for security headers
3. **Rate Limiting**: Protect against DDoS and brute force
4. **Input Validation**: Always validate with Zod/Joi
5. **SQL Injection**: Use Prisma/ORM with parameterized queries
6. **XSS Protection**: Sanitize user inputs
7. **CORS**: Configure allowed origins properly
8. **JWT**: Use strong secrets, implement token rotation
9. **HTTPS**: Always use in production
10. **Dependencies**: Regular `bun update` and security audits

---

## 🎯 Performance Optimization Checklist

- ✅ Enable compression middleware
- ✅ Implement Redis caching for frequent queries
- ✅ Use database connection pooling
- ✅ Add database indexes on frequently queried fields
- ✅ Implement pagination for list endpoints
- ✅ Use lazy loading for relationships
- ✅ Enable HTTP/2 if possible
- ✅ Optimize Docker image size (multi-stage builds)
- ✅ Use CDN for static assets
- ✅ Implement proper error handling (no memory leaks)
- ✅ Monitor memory usage and optimize
- ✅ Use streaming for large data transfers

---

## 📋 API Versioning Strategy

### URL Versioning (Recommended)

```
/api/v1/users
/api/v2/users
```

### Route Structure

```ts
// routes/index.ts
import express from "express";
import v1Routes from "./v1";
import v2Routes from "./v2";

const router = express.Router();

router.use("/v1", v1Routes);
router.use("/v2", v2Routes);

export default router;
```

---

## 🧭 Development Workflow

1. **Create Feature Branch**

   ```bash
   git checkout -b feature/user-authentication
   ```

2. **Implement Feature**

   - Add route in `routes/v1/`
   - Create controller in `controllers/`
   - Add service logic in `services/`
   - Create validation schema in `validations/`

3. **Write Tests**

   - Unit tests for services
   - Integration tests for endpoints

4. **Run Quality Checks**

   ```bash
   bun run lint
   bun run format
   bun run test
   ```

5. **Commit Changes**

   ```bash
   git commit -m "feat: add user authentication endpoint"
   ```

6. **Create Pull Request**

---

## 📝 Commit Convention (Conventional Commits)

```
feat: new feature
fix: bug fix
refactor: code refactoring
chore: tooling or config changes
docs: documentation updates
test: adding or updating tests
perf: performance improvements
style: code style changes (formatting)
ci: CI/CD changes
```

### Examples

```
feat: add user registration endpoint
fix: resolve memory leak in cache service
refactor: optimize database queries
chore: update dependencies
docs: add API documentation
test: add integration tests for auth
perf: implement connection pooling
```

---

## 🎓 Best Practices Summary

### Code Organization

- ✅ Separate concerns (routes, controllers, services, models)
- ✅ Use dependency injection where appropriate
- ✅ Keep functions small and focused
- ✅ Write self-documenting code with clear names

### Error Handling

- ✅ Always use try-catch in async functions
- ✅ Create custom error classes
- ✅ Log errors with context (requestId, userId, etc.)
- ✅ Never expose internal errors to clients in production
- ✅ Use centralized error handling middleware

### Database

- ✅ Use transactions for multi-step operations
- ✅ Implement proper indexing strategy
- ✅ Use connection pooling
- ✅ Handle database connection failures gracefully
- ✅ Implement read replicas for high-read workloads

### Caching

- ✅ Cache frequently accessed data
- ✅ Set appropriate TTL (Time To Live)
- ✅ Implement cache invalidation strategy
- ✅ Use cache-aside pattern
- ✅ Monitor cache hit/miss ratio

### API Design

- ✅ Use RESTful principles
- ✅ Version your APIs
- ✅ Implement pagination for collections
- ✅ Use proper HTTP status codes
- ✅ Document with OpenAPI/Swagger

---

## 📚 Example Implementation

### Complete User Module Example

#### 1. Route Definition

```ts
// src/routes/v1/user.route.ts
import express from "express";
import { UserController } from "@/controllers/user.controller";
import { authMiddleware } from "@/middlewares/auth.middleware";
import { validate } from "@/middlewares/validate.middleware";
import {
  createUserSchema,
  updateUserSchema,
} from "@/validations/user.validation";

const router = express.Router();
const userController = new UserController();

router.post("/", validate(createUserSchema), userController.createUser);

router.get("/", authMiddleware, userController.getUsers);

router.get("/:id", authMiddleware, userController.getUserById);

router.put(
  "/:id",
  authMiddleware,
  validate(updateUserSchema),
  userController.updateUser
);

router.delete("/:id", authMiddleware, userController.deleteUser);

export default router;
```

#### 2. Controller

```ts
// src/controllers/user.controller.ts
import { Request, Response, NextFunction } from "express";
import { UserService } from "@/services/user.service";
import { ResponseHelper } from "@/utils/response.helper";
import { AppError } from "@/middlewares/error.middleware";

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  createUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.userService.createUser(req.body);
      return ResponseHelper.success(
        res,
        user,
        "User created successfully",
        201
      );
    } catch (error) {
      next(error);
    }
  };

  getUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;

      const result = await this.userService.getUsers(page, limit, search);

      return ResponseHelper.paginated(
        res,
        result.users,
        page,
        limit,
        result.total
      );
    } catch (error) {
      next(error);
    }
  };

  getUserById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.userService.getUserById(req.params.id);

      if (!user) {
        throw new AppError("User not found", 404, "USER_NOT_FOUND");
      }

      return ResponseHelper.success(res, user);
    } catch (error) {
      next(error);
    }
  };

  updateUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.userService.updateUser(req.params.id, req.body);
      return ResponseHelper.success(res, user, "User updated successfully");
    } catch (error) {
      next(error);
    }
  };

  deleteUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.userService.deleteUser(req.params.id);
      return ResponseHelper.success(res, null, "User deleted successfully");
    } catch (error) {
      next(error);
    }
  };
}
```

#### 3. Service

```ts
// src/services/user.service.ts
import { prisma } from "@/config/database";
import { cacheService } from "@/cache/cache.service";
import { AppError } from "@/middlewares/error.middleware";
import { hashPassword } from "@/utils/password.helper";
import { logger } from "@/utils/logger";

interface CreateUserDto {
  email: string;
  name: string;
  password: string;
}

interface UpdateUserDto {
  email?: string;
  name?: string;
  password?: string;
}

export class UserService {
  private cachePrefix = "user:";

  async createUser(data: CreateUserDto) {
    try {
      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser) {
        throw new AppError("User already exists", 400, "USER_EXISTS");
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
      logger.error("Error creating user:", error);
      throw error;
    }
  }

  async getUsers(page: number, limit: number, search?: string) {
    try {
      const skip = (page - 1) * limit;

      const where = search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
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
          orderBy: { createdAt: "desc" },
        }),
        prisma.user.count({ where }),
      ]);

      return { users, total };
    } catch (error) {
      logger.error("Error fetching users:", error);
      throw error;
    }
  }

  async getUserById(id: string) {
    try {
      // Try cache first
      const cached = await cacheService.get(`${this.cachePrefix}${id}`);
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
      logger.error("Error fetching user:", error);
      throw error;
    }
  }

  async updateUser(id: string, data: UpdateUserDto) {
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
      logger.error("Error updating user:", error);
      throw error;
    }
  }

  async deleteUser(id: string) {
    try {
      await prisma.user.delete({
        where: { id },
      });

      // Invalidate cache
      await cacheService.del(`${this.cachePrefix}${id}`);

      logger.info(`User deleted: ${id}`);
    } catch (error) {
      logger.error("Error deleting user:", error);
      throw error;
    }
  }
}
```

#### 4. Validation Schema

```ts
// src/validations/user.validation.ts
import { z } from "zod";

export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address"),
    name: z.string().min(2, "Name must be at least 2 characters"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        "Password must contain uppercase, lowercase, number and special character"
      ),
  }),
});

export const updateUserSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address").optional(),
    name: z.string().min(2, "Name must be at least 2 characters").optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        "Password must contain uppercase, lowercase, number and special character"
      )
      .optional(),
  }),
});
```

#### 5. Validation Middleware

```ts
// src/middlewares/validate.middleware.ts
import { Request, Response, NextFunction } from "express";
import { AnyZodObject, ZodError } from "zod";
import { AppError } from "./error.middleware";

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
          path: err.path.join("."),
          message: err.message,
        }));

        return res.status(400).json({
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Validation failed",
            details: messages,
          },
        });
      }
      next(error);
    }
  };
};
```

---

## 🔐 Authentication Example

### JWT Authentication Middleware

```ts
// src/middlewares/auth.middleware.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "./error.middleware";
import { env } from "@/config/env";

interface JwtPayload {
  userId: string;
  email: string;
}

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (!token) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError("Invalid token", 401, "INVALID_TOKEN"));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new AppError("Token expired", 401, "TOKEN_EXPIRED"));
    } else {
      next(error);
    }
  }
};
```

### Auth Service

```ts
// src/services/auth.service.ts
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { prisma } from "@/config/database";
import { AppError } from "@/middlewares/error.middleware";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";

export class AuthService {
  async login(email: string, password: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email },
        env.JWT_SECRET,
        { expiresIn: env.JWT_EXPIRES_IN || "7d" }
      );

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
      logger.error("Login error:", error);
      throw error;
    }
  }

  async verifyToken(token: string) {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      return decoded;
    } catch (error) {
      throw new AppError("Invalid token", 401, "INVALID_TOKEN");
    }
  }
}
```

---

## 🧪 Advanced Features

### 1. Background Jobs with BullMQ

```ts
// src/queues/email.queue.ts
import { Queue, Worker } from "bullmq";
import { redis } from "@/config/redis";
import { logger } from "@/utils/logger";

export const emailQueue = new Queue("email", {
  connection: redis,
});

// Worker
const emailWorker = new Worker(
  "email",
  async (job) => {
    const { to, subject, body } = job.data;

    logger.info(`Sending email to ${to}`);

    // Send email logic here
    // await sendEmail({ to, subject, body });

    return { sent: true };
  },
  {
    connection: redis,
    concurrency: 5,
  }
);

emailWorker.on("completed", (job) => {
  logger.info(`Email job ${job.id} completed`);
});

emailWorker.on("failed", (job, err) => {
  logger.error(`Email job ${job?.id} failed:`, err);
});

// Usage in service
export async function sendWelcomeEmail(email: string, name: string) {
  await emailQueue.add("welcome", {
    to: email,
    subject: "Welcome!",
    body: `Hello ${name}!`,
  });
}
```

### 2. File Upload Handling

```ts
// src/middlewares/upload.middleware.ts
import multer from "multer";
import path from "path";
import { AppError } from "./error.middleware";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname)
    );
  },
});

const fileFilter = (req: any, file: Express.Multer.File, cb: any) => {
  const allowedTypes = /jpeg|jpg|png|gif|pdf/;
  const extname = allowedTypes.test(
    path.extname(file.originalname).toLowerCase()
  );
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new AppError("Invalid file type", 400, "INVALID_FILE_TYPE"));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});
```

### 3. WebSocket Support (Optional)

```ts
// src/websocket/server.ts
import { Server } from "socket.io";
import { Server as HTTPServer } from "http";
import { logger } from "@/utils/logger";

export function initializeWebSocket(httpServer: HTTPServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN?.split(",") || "*",
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    logger.info(`WebSocket client connected: ${socket.id}`);

    socket.on("disconnect", () => {
      logger.info(`WebSocket client disconnected: ${socket.id}`);
    });

    socket.on("message", (data) => {
      logger.info("Received message:", data);
      socket.emit("response", { message: "Message received" });
    });
  });

  return io;
}
```

---

## 📈 Production Deployment Checklist

### Pre-Deployment

- [ ] All tests passing
- [ ] Code reviewed and approved
- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] Redis configured and accessible
- [ ] SSL certificates installed
- [ ] Monitoring tools configured
- [ ] Logging configured
- [ ] Backup strategy implemented

### Deployment Steps

1. Build Docker image
2. Push to container registry
3. Update environment variables
4. Run database migrations
5. Deploy new version (rolling update)
6. Health check validation
7. Monitor logs and metrics
8. Rollback plan ready

### Post-Deployment

- [ ] Verify health endpoints
- [ ] Check application logs
- [ ] Monitor performance metrics
- [ ] Test critical user flows
- [ ] Check error rates
- [ ] Verify database connections
- [ ] Confirm cache functionality

---

## 🔧 Troubleshooting Guide

### Common Issues

#### 1. Database Connection Issues

```ts
// Add retry logic
async function connectWithRetry(retries = 5) {
  for (let i = 0; i < retries; i++) {
    try {
      await prisma.$connect();
      logger.info("Database connected");
      return;
    } catch (error) {
      logger.error(`Connection attempt ${i + 1} failed`);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
  throw new Error("Failed to connect to database");
}
```

#### 2. Memory Leaks

- Use `clinic.js` for diagnostics
- Monitor with `process.memoryUsage()`
- Close database connections properly
- Clear intervals/timeouts

#### 3. High CPU Usage

- Profile with `0x` or Chrome DevTools
- Optimize database queries
- Implement caching
- Use worker threads for CPU-intensive tasks

#### 4. Slow Responses

- Add request timing middleware
- Check database query performance
- Verify cache hit rates
- Review N+1 query problems

---

## 📚 Additional Resources

### Documentation

- [Bun Documentation](https://bun.sh/docs)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [Prisma Documentation](https://www.prisma.io/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

### Tools

- **Postman/Insomnia**: API testing
- **k6/Artillery**: Load testing
- **Sentry**: Error tracking
- **Datadog/New Relic**: APM monitoring
- **Grafana**: Metrics visualization

### Learning

- RESTful API Design Best Practices
- Microservices Architecture Patterns
- Database Optimization Techniques
- Security Best Practices for APIs

---

## 🎯 Next Steps

1. **Clone and customize** this boilerplate for your project
2. **Configure** environment variables for your setup
3. **Add** your business logic in services
4. **Implement** authentication and authorization
5. **Write** comprehensive tests
6. **Deploy** to your preferred platform
7. **Monitor** and optimize based on metrics

---

## 🤝 Contributing

When contributing to this boilerplate:

1. Follow the established code style
2. Write tests for new features
3. Update documentation
4. Use conventional commits
5. Submit detailed pull requests

---

## 📄 License

MIT License - Feel free to use this boilerplate for any project

---

## 📞 Support

For issues, questions, or contributions:

- Create an issue in the repository
- Review existing documentation
- Check troubleshooting guide
- Contact the development team

---

**Version:** 2.0.0  
**Last Updated:** 2025  
**Maintained by:** Your Development Team

---

## 🎉 Summary

This boilerplate provides a **production-ready foundation** for building scalable REST APIs with:

✅ **Modern Stack**: Bun + Express + TypeScript  
✅ **Clean Architecture**: Layered structure with clear separation  
✅ **Performance**: Redis caching, connection pooling, compression  
✅ **Security**: Helmet, rate limiting, input validation, JWT  
✅ **Observability**: Structured logging, metrics, health checks  
✅ **DevOps Ready**: Docker, CI/CD, graceful shutdown  
✅ **Testing**: Unit, integration, and E2E test setup  
✅ **Scalability**: Designed for high-load applications

**Start building your next API project with confidence! 🚀**
