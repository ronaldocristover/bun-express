# 🚀 Bun Express REST API

A production-ready REST API boilerplate built with **Bun + Express + TypeScript** following the complete API specification.

## 📋 Features

✅ **Modern Stack**: Bun, Express.js, TypeScript, Prisma, Redis
✅ **Clean Architecture**: Layered structure with clear separation of concerns
✅ **Security**: Helmet, rate limiting, input validation, JWT authentication
✅ **Performance**: Redis caching, connection pooling, compression
✅ **Observability**: Structured logging, health checks, error tracking
✅ **DevOps Ready**: Docker, docker-compose, environment configuration
✅ **Testing**: Unit and integration test setup
✅ **Type Safety**: Full TypeScript implementation with Zod validation

## 🚀 Quick Start

### Prerequisites

- [Bun](https://bun.sh/) installed
- [PostgreSQL](https://www.postgresql.org/) database
- [Redis](https://redis.io/) server (optional but recommended)

### Installation

```bash
# Clone repository
git clone <your-repo-url>
cd bun-express

# Install dependencies
bun install

# Copy environment variables
cp .env.example .env

# Update .env with your configuration
# Especially DATABASE_URL and JWT_SECRET
```

### Database Setup

```bash
# Generate Prisma client
bun run prisma:generate

# Run database migrations (when you have actual migrations)
bun run prisma:migrate

# View database in Prisma Studio
bun run prisma:studio
```

### Running the Application

```bash
# Development mode (with hot reload)
bun run dev

# Production mode
bun run build
bun run start
```

The API will be available at `http://localhost:3000`

## 📁 Project Structure

```
src/
├── app.ts                      # Express app setup
├── server.ts                   # Server entry point
├── routes/                     # API routes (versioned)
│   ├── index.ts
│   └── v1/
│       ├── index.ts
│       ├── user.route.ts
│       └── auth.route.ts
├── controllers/                # Request/response handlers
│   ├── user.controller.ts
│   └── auth.controller.ts
├── services/                   # Business logic
│   ├── user.service.ts
│   └── auth.service.ts
├── middlewares/                # Express middlewares
│   ├── auth.middleware.ts
│   ├── error.middleware.ts
│   ├── logger.middleware.ts
│   ├── rate-limit.middleware.ts
│   ├── request-id.middleware.ts
│   └── validate.middleware.ts
├── config/                     # Configuration
│   ├── env.ts
│   ├── database.ts
│   └── redis.ts
├── utils/                      # Utility functions
│   ├── logger.ts
│   ├── response.helper.ts
│   ├── password.helper.ts
│   └── constants.ts
├── validations/                # Request validation schemas
│   ├── user.validation.ts
│   └── auth.validation.ts
├── cache/                      # Caching service
│   └── cache.service.ts
└── types/                      # TypeScript type definitions
    ├── express.d.ts
    └── index.ts
```

## 🔗 API Endpoints

### Health Check

- `GET /health` - Health status check

### Authentication

- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout (requires auth)

### Users

- `GET /api/v1/users` - Get users list (supports pagination & search)
- `GET /api/v1/users/:id` - Get user by ID
- `POST /api/v1/users` - Create new user
- `PUT /api/v1/users/:id` - Update user (requires auth)
- `DELETE /api/v1/users/:id` - Delete user (requires auth)

## 📝 API Usage Examples

### Register User

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "John Doe",
    "password": "SecurePass123!"
  }'
```

### Login

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

### Get Users (Authenticated)

```bash
curl -X GET http://localhost:3000/api/v1/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 🔧 Configuration

The application uses environment variables for configuration. See `.env.example` for all available options:

```env
# Application
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/dbname

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
```

## 🧪 Testing

```bash
# Run all tests
bun run test

# Run tests in watch mode
bun run test:watch

# Run tests with coverage
bun run test:coverage
```

## 🐳 Docker Deployment

### Development

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production

```bash
# Build Docker image
docker build -t bun-express-api .

# Run container
docker run -p 3000:3000 bun-express-api
```

## 📊 Monitoring

### Health Check

```bash
curl http://localhost:3000/health
```

### Logging

The application uses structured logging with Winston:

- **Development**: Console output with pretty formatting
- **Production**: JSON logs with optional Loki integration

## 🛡️ Security Features

- **Helmet.js**: Security headers
- **Rate Limiting**: Protection against DDoS attacks
- **Input Validation**: Zod schemas for all endpoints
- **Password Hashing**: bcrypt with salt rounds
- **JWT Authentication**: Secure token-based auth
- **CORS**: Configurable cross-origin policies

## 🚀 Performance Features

- **Redis Caching**: User data caching with TTL
- **Connection Pooling**: Database connection management
- **Compression**: Gzip response compression
- **Request ID Tracking**: Distributed tracing support

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run linting and tests
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

---

**Built with ❤️ using [Bun](https://bun.sh/)**
