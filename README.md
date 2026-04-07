# 🎟️ Promo Code API

REST API for managing promotional codes and their activations, built with NestJS, Prisma, and PostgreSQL.

---

## Table of Contents

1. [Introduction](#introduction)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Architecture](#architecture)
5. [API Endpoints](#api-endpoints)
6. [Running Locally](#running-locally)
7. [Database Migration](#database-migration)
8. [Running with Docker](#running-with-docker)
9. [Running Tests](#running-tests)
10. [Environment Variables](#environment-variables)

---

## Introduction

The Promo Code API allows you to:

- **Create and manage promo codes** — each with a discount percentage, activation limit, and expiration date
- **Activate promo codes by email** — each email can activate a given code only once
- **Enforce business rules** — codes cannot be activated past their limit or after expiry, race conditions are prevented via serializable DB transactions

The API is fully documented via Swagger at `/docs` and can be tested end-to-end using `endpoints.http` in VS Code with the REST Client extension.

---

## Tech Stack Used

| Layer      | Technology                          | Purpose                                                    |
| ---------- | ----------------------------------- | ---------------------------------------------------------- |
| Runtime    | Node.js 22                          | JavaScript runtime                                         |
| Framework  | NestJS 11                           | Modular backend framework                                  |
| Language   | TypeScript 5                        | Type safety across the codebase                            |
| ORM        | Prisma 7                            | Type-safe DB access + migrations                           |
| Database   | PostgreSQL 17                       | Relational DB for persistent storage                       |
| Validation | class-validator + class-transformer | Request DTO validation                                     |
| API Docs   | Swagger / Rest Client(VSCODE)       | Interactive API docs on the web                            |
| Logging    | Pino                                | For logging to console and also Persist inside logs folder |
| Testing    | jest                              | Fast unit test runner compatible with TS                   |
| Containers | Docker + Docker Compose             | Reproducible dev and prod environments                     |

---

## Project Structure

```
promo-code-system/
├── prisma/
    ├── models
         ├──activation.prisma
         ├──promo.prisma
│   ├── schema.prisma          # Data model definitions
│   └── migrations/            # Auto-generated SQL migration files
│       └── 20260406182325_init/
│           └── migration.sql
├── src/
│   ├── main.ts                # Bootstrap: Swagger, global pipes/filters
│   ├── app.module.ts          # Root module wiring
│   ├── prisma/
│   │   ├── prisma.service.ts  # PrismaClient wrapper (connect/disconnect lifecycle)
│   │   └── prisma.module.ts   # Global Prisma module
│   ├── modules/
    |      ├── promo-codes/
│   │      |      ├── dto/
│   │      |      │   ├── create-promo-code.dto.ts   # Input validation for creation
│   │      |      │   ├── query-promo-code.dto.ts    # Pagination + filter params
│   │      |      │   └── promo-code.entity.ts       # Response shape with derived fields
│   │      |      ├── promo-codes.controller.ts      # HTTP route handlers
│   │      |      ├── promo-codes.service.ts         # Business logic
│   │      |      └── promo-codes.module.ts
│   |      |--activations/
│   │         ├── dto/
│   │         │   ├── activate-promo-code.dto.ts # Input: email + code
│   │         │   ├── query-activation.dto.ts    # Pagination + filter params
│   │         │   └── activation.entity.ts       # Response shape
│   │         ├── activations.controller.ts      # HTTP route handlers
│   │         ├── activations.service.ts         # Business logic + race-safe transaction
│   │         └── activations.module.ts
│   │
│   └── common/
│       ├── dto/
│       │   └── pagination.dto.ts          # Shared pagination query + result types
│       ├── filters/
│       │   └── http-exception.filter.ts   # Unified error response shape
│       └── interceptors/
│           └── response.interceptor.ts    # Wraps all responses in {success, data, ...}
├── test/
│   ├── promo-codes.service.spec.ts        # Unit tests for PromoCodesService
│   ├── activations.service.spec.ts        # Unit tests for ActivationsService
│   └── promo-code.entity.spec.ts          # Unit tests for entity derived fields
├── .env.example                           # Environment variable template
├── docker-compose.yml                     # Production Docker Compose
├── docker-compose.dev.yml                 # Dev overlay (hot reload)
├── Dockerfile                             # Multi-stage build
├── endpoints.http                         # VS Code REST Client test file
├── Architecture.md                        # Architecture deep-dive
└── vitest.config.ts                       # Test runner configuration
```

---

## Architecture

For a detailed breakdown of the architecture, design decisions, request lifecycle, and concurrency strategy, see **[Architecture.md](./Architecture.md)**.

---

## API Endpoints

The full interactive API documentation is available at **`http://localhost:5000/docs`** (Swagger UI) once the server is running.

You can also test all endpoints directly in VS Code using the **[endpoints.http](./endpoints.http)** file with the [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client) extension.

### Promo Codes

| Method   | Path                             | Description                         |
| -------- | -------------------------------- | ----------------------------------- |
| `POST`   | `/api/v1/promo-codes`            | Create a new promo code             |
| `GET`    | `/api/v1/promo-codes`            | List all promo codes (paginated)    |
| `GET`    | `/api/v1/promo-codes/:id`        | Get a promo code by UUID            |
| `GET`    | `/api/v1/promo-codes/code/:code` | Get a promo code by its code string |
| `DELETE` | `/api/v1/promo-codes/:id`        | Delete a promo code                 |

### Activations

| Method | Path                                        | Description                            |
| ------ | ------------------------------------------- | -------------------------------------- |
| `POST` | `/api/v1/activations`                       | Activate a promo code for an email     |
| `GET`  | `/api/v1/activations`                       | List all activations (paginated)       |
| `GET`  | `/api/v1/activations/:id`                   | Get an activation by UUID              |
| `GET`  | `/api/v1/activations/by-email/:email`       | All activations for a given email      |
| `GET`  | `/api/v1/activations/by-promo/:promoCodeId` | All activations for a given promo code |

---

## Running Locally

### Prerequisites

- Node.js >= 20
- PostgreSQL 16 running locally (or use Docker just for the DB — see below)
- pnpm

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/your-username/promo-code-system.git
cd promo-code-system

# 2. Install dependencies
pnpm install

# 3. Configure environment
cp .env.example .env
# Edit .env and set your DATABASE_URL

# 4. Run database migrations it runs migration and generation script that found scripts/prisma.ts
pnpm run prisma:dev

# 5. Start the development server (with hot reload)
pnpm run start:dev
```

The API will be available at **`http://localhost:5000/api/v1`**  
Swagger docs at **`http://localhost:5000/docs`**

---

## Database Migration

Prisma manages all migrations. The migration files live in `prisma/migrations/`.

```bash
# Create and apply a new migration with selection locally or production (It runs scrips/prisma.ts)
pnpm run prisma:dev

# Create and apply a new migration (dev only — generates SQL)
pnpm run prisma:migrate

# Apply existing migrations to production DB (no schema drift)
pnpm run prisma:migrate:prod

# Regenerate the Prisma Client after schema changes
pnpm run prisma:generate

# Open Prisma Studio (visual DB browser)
pnpm run prisma:studio
```

> **Note:** In Docker, migrations are applied automatically at container startup via `prisma migrate deploy`.

---

## Running with Docker

### Production (full stack)

```bash
# Build and start both API and PostgreSQL
docker compose up --build

# Run in background
docker compose up --build -d
```

The API will be available at **`http://localhost:5000`**


### Useful Docker commands

```bash
# Stop all containers
docker compose down

# Stop and remove volumes (wipes the database)
docker compose down -v

# View logs
docker compose logs -f api

# Run a command inside the API container
docker compose exec api sh
```

---

## Running Tests

```bash
# Run all tests once
pnpm test

# Run in watch mode
pnpm run test:watch

# Run with coverage report
pnpm run test:coverage
```

Tests use **Vitest** with fully mocked Prisma so no database connection is needed.

---

## Environment Variables

| Variable       | Required | Default       | Description                     |
| -------------- | -------- | ------------- | ------------------------------- |
| `DATABASE_URL` | ✅       | —             | PostgreSQL connection string    |
| `PORT`         | ❌       | `5000`        | HTTP port the server listens on |
| `NODE_ENV`     | ❌       | `development` | `development` or `production`   |

Example:

```
## for Local
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/promo_db?schema=public"
##For Docker 
DATABASE_URL=postgresql://postgres:admin@db:5432/PromoCodeSystem
PORT=5000
NODE_ENV=development
```
