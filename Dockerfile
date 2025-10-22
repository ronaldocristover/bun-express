# Even more aggressive optimization
FROM oven/bun:1-alpine as builder

WORKDIR /app
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile
COPY . .
RUN bunx prisma generate && bun run build

# Production - distroless-style
FROM oven/bun:1-alpine

RUN apk add --no-cache openssl curl

WORKDIR /app

# Copy built application
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/package.json ./

# Only install production dependencies
RUN bun install --frozen-lockfile --production && \
  bun pm cache rm && \
  rm -rf /root/.bun/install/cache

USER bun
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

CMD ["bun", "run", "dist/server.js"]