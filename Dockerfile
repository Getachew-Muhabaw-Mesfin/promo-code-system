# Use Alpine Node
FROM node:22-alpine

WORKDIR /app

# Install bash (needed for scripts) + pnpm
RUN apk add --no-cache bash \
    && npm install -g pnpm

# Copy package files first for caching
COPY package.json pnpm-lock.yaml ./

# Install all deps
RUN pnpm install --frozen-lockfile

# Copy rest of the app
COPY . .

# Generate Prisma client
RUN pnpm exec prisma generate

# Build NestJS app
RUN pnpm run build

# Expose port
EXPOSE 5000

# Run the app: run migrations first, then start
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && pnpm run start"]