# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

description: Production-ready REST API using Bun runtime with Express.js framework and TypeScript.
globs: "*.ts, *.js, *.json"
alwaysApply: false

## Development Commands

```bash
# Development
bun run dev                    # Start with hot reload (uses --watch)
bun test                       # Run tests using Bun test framework
bun run test:watch            # Run tests in watch mode
bun run test:coverage         # Run tests with coverage

# Production
bun run build                 # Build for production (Bun target)
bun run start                 # Start production server

# Database (Prisma)
bun run prisma:generate       # Generate Prisma client
bun run prisma:migrate        # Run database migrations
bun run prisma:studio         # Open Prisma Studio

# Code Quality
bun run lint                  # Run ESLint
bun run lint:fix             # Fix linting issues
bun run format               # Format with Prettier
bun run format:check         # Check formatting

# Docker
bun run docker:build         # Build Docker image
bun run docker:run           # Start with docker-compose
bun run docker:stop          # Stop docker-compose
```

## Architecture Overview

This is a **Bun + Express.js** REST API following clean architecture principles, **NOT** a pure Bun.serve() application.

### Key Architecture Points
- **Runtime**: Uses Bun for execution speed and tooling
- **Framework**: Express.js for web server (despite Bun.serve() availability)
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis with ioredis (not Bun.redis)
- **Authentication**: JWT with bcrypt password hashing
- **Validation**: Zod schemas for request validation and environment variables
- **Testing**: Bun test framework with mocking capabilities

### Project Structure & Patterns

```
src/
├── app.ts                   # Express app configuration (middleware, routes)
├── server.ts                # Server entry point with graceful shutdown
├── config/                  # Configuration management
│   ├── env.ts              # Environment variables validated with Zod
│   ├── database.ts         # Prisma client setup
│   └── redis.ts            # Redis connection (ioredis)
├── routes/                  # API routes (versioned)
│   └── v1/
├── controllers/             # Request/response handlers (Express pattern)
├── services/               # Business logic layer
├── middlewares/            # Express middleware
├── validations/            # Zod validation schemas
├── utils/                  # Utility functions
├── cache/                  # Caching service
└── types/                  # TypeScript type definitions
```

### Important Development Notes

1. **Environment Setup**:
   - Uses `dotenv` for .env loading (despite Bun's built-in support)
   - Environment variables validated with Zod in `src/config/env.ts`
   - Copy `.env.example` to `.env` and configure before development

2. **Database Setup**:
   - Must run `bun run prisma:generate` before development
   - Uses Prisma client with connection pooling
   - Graceful error handling for Prisma errors (P2021, etc.)

3. **Import Aliases**: Uses `@/*` path aliases configured in tsconfig.json for clean imports

4. **Error Handling**: Centralized error handling middleware with structured logging

5. **Testing Patterns**:
   - Uses Bun test framework with `mock.module()` for dependency mocking
   - Test files located in `tests/unit/` and `tests/integration/`

### Key Technologies & Usage

- **Express.js**: Use Express patterns, not Bun.serve()
- **Prisma**: Use `@prisma/client` for database operations
- **Redis**: Use `ioredis` (imported from `@config/redis.ts`)
- **Validation**: Zod schemas in `src/validations/`
- **Authentication**: JWT middleware with bcrypt for passwords
- **Logging**: Winston with structured logging and optional Loki integration

### Critical: What NOT to Do

- **DO NOT** use `Bun.serve()` - this codebase uses Express.js
- **DO NOT** use `Bun.redis` - this codebase uses ioredis
- **DO NOT** use `bun:sqlite` or `Bun.sql` - uses Prisma with PostgreSQL
- **DO NOT** rely on Bun's automatic .env loading - uses dotenv explicitly

### API Structure

- Base URL: `http://localhost:3000` (development)
- Health check: `GET /health`
- API routes: `/api/v1/`
- Authentication: JWT Bearer tokens
- Response format: Consistent JSON with success/error structure

### Error Handling

All Prisma errors are caught and handled appropriately:
- P2021 (table does not exist): Returns 500 with "Database configuration error"
- Other Prisma errors: Returns 500 with "Database operation failed"
- Proper logging while hiding sensitive details from clients

### Docker Development

Use `docker-compose up -d` for full development stack including PostgreSQL and Redis.