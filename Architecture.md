# Architecture

## Overview

The Promo Code API is a stateless REST service built on **NestJS** with **Prisma** ORM and **PostgreSQL**. It is designed to be:

- **Correct under concurrency** — serializable transactions prevent double-activation race conditions
- **Predictable** — every endpoint returns the same `{success, statusCode, data, timestamp}` envelope
- **Validatable** — all inputs are validated at the controller boundary via class-validator before reaching service logic
- **Containerised** — a multi-stage Dockerfile and Docker Compose bring up with one command

---

## High-Level Component Diagram

```
┌─────────────────────────────────────────────────────┐
│                  HTTP Client                        │
└────────────────────────┬────────────────────────────┘
                         │ HTTP
┌────────────────────────▼────────────────────────────┐
│                  NestJS App                         │
│                                                     │
│  GlobalValidationPipe ──► Controller                │
│                               │                     │
│  ResponseInterceptor  ◄── Service                   │
│  HttpExceptionFilter  ◄── Service (errors)          │
│                               │                     │
│                           PrismaService             │
└───────────────────────────────┬─────────────────────┘
                                │ TCP
              ┌─────────────────▼─────────────────┐
              │          PostgreSQL 16             │
              │   promo_codes  │  activations      │
              └───────────────────────────────────┘
```

---

## Module Structure

NestJS organises code into **modules**. Each feature owns its controller, service, and DTOs. Cross-cutting concerns live in `common/`.

```
AppModule
├── PrismaModule (Global)       — singleton DB client
├── PromoCodesModule            — CRUD for promo codes
└── ActivationsModule           — activate + query activations
```

`PrismaModule` is marked `@Global()` so `PrismaService` is injectable everywhere without repeated imports.

---

## Request Lifecycle

```
Incoming Request
      │
      ▼
[Global Validation Pipe]
  • Strips unknown fields (whitelist: true)
  • Rejects extra fields (forbidNonWhitelisted: true)
  • Transforms query strings to typed values
      │
      ▼
[Controller]
  • Extracts params / body / query
  • Delegates to Service — zero business logic here
      │
      ▼
[Service]
  • Validates business rules (e.g., expiry in future)
  • Calls Prisma for DB operations
  • Throws typed NestJS exceptions on failures
      │
      ▼
[PrismaService]
  • Executes SQL via Prisma Client
  • Managed connection pool
      │
      ▼
[ResponseInterceptor]            ← success path
  • Wraps result in {success:true, statusCode, data, timestamp}
      │
      ▼
[HttpExceptionFilter]            ← error path
  • Catches HttpException + Prisma errors
  • Returns {success:false, statusCode, message, errors?, timestamp, path}
```

---

## Data Model

```
promo_codes
─────────────────────────────────
id               UUID  PK
code             TEXT  UNIQUE  NOT NULL
discount         INT   NOT NULL        (1–100)
activation_limit INT   NOT NULL
expires_at       TIMESTAMPTZ NOT NULL
created_at       TIMESTAMPTZ DEFAULT now()
updated_at       TIMESTAMPTZ (auto-updated)

activations
─────────────────────────────────
id               UUID  PK
email            TEXT  NOT NULL
promo_code_id    UUID  FK → promo_codes.id  ON DELETE CASCADE
activated_at     TIMESTAMPTZ DEFAULT now()

UNIQUE (email, promo_code_id)   ← prevents duplicate activations at DB level
INDEX  (promo_code_id)          ← fast count queries per code
```

The `UNIQUE (email, promo_code_id)` index is the **last line of defence** against duplicate activations. Even if application logic somehow allows two concurrent requests through, PostgreSQL will reject the second insert with a unique constraint violation, which is mapped to a `409 Conflict`.

---

## Concurrency & Race Condition Handling

The most critical section is promo code activation. A naive implementation checking the count then inserting is vulnerable to a **TOCTOU (Time-Of-Check Time-Of-Use)** race:

```
Thread A: count = 9  (limit = 10) → ok to proceed
Thread B: count = 9  (limit = 10) → ok to proceed
Thread A: INSERT activation → count = 10
Thread B: INSERT activation → count = 11  ❌ over limit
```

### Solution: Serializable Transaction + Row-Level Lock

The `ActivationsService.activate` method runs inside a **serializable transaction** and issues a `SELECT ... FOR UPDATE` on the promo code row before counting activations:

```sql
SELECT id, code, discount, activation_limit, expires_at
FROM promo_codes
WHERE code = $1
FOR UPDATE
```

`FOR UPDATE` acquires an exclusive row lock. Any concurrent transaction trying to activate the same promo code will block until the first completes. This collapses the race into sequential processing.

Additionally:
- The `UNIQUE (email, promo_code_id)` DB constraint catches any duplicate that slips through
- Prisma maps the resulting `P2002` constraint error to a clean `409 Conflict` response

---

## API Response Contract

All successful responses:

```json
{
  "success": true,
  "statusCode": 200,
  "data": { ... },
  "timestamp": "2024-06-01T12:00:00.000Z"
}
```

All error responses:

```json
{
  "success": false,
  "statusCode": 422,
  "message": "Promo code \"SAVE25\" has reached its activation limit",
  "timestamp": "2024-06-01T12:00:00.000Z",
  "path": "/api/activations"
}
```

Validation errors include an `errors` array:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    "code must contain only uppercase letters, digits, hyphens, or underscores",
    "discount must not be greater than 100"
  ],
  "timestamp": "...",
  "path": "..."
}
```

---

## Error Catalogue

| HTTP Status | When |
|---|---|
| `400 Bad Request` | Validation failed / expiry date in the past |
| `404 Not Found` | Promo code or activation ID does not exist |
| `409 Conflict` | Code already exists / email already activated this code |
| `422 Unprocessable Entity` | Code is expired or has reached its activation limit |
| `500 Internal Server Error` | Unexpected server error |

---

## Key Design Decisions

**Why NestJS?**  
Provides a strong module/DI system that enforces separation of concerns. The decorator-based Swagger integration means the OpenAPI spec stays in sync with the code automatically.

**Why Prisma?**  
Fully type-safe query builder generated from the schema. Migrations are SQL files (auditable). The `$queryRaw` escape hatch lets us issue `FOR UPDATE` where needed without losing type safety elsewhere.

**Why `FOR UPDATE` instead of optimistic locking?**  
Optimistic locking requires a retry loop in application code and adds complexity. For a low-throughput endpoint like promo code activation, pessimistic locking is simpler, correct, and fast enough.

**Why no Redis?**  
The task does not require distributed caching or rate limiting. Adding Redis would be premature complexity. If needed in future (e.g. rate-limit activations per IP), it slots in as a NestJS CacheModule with minimal refactoring.

**Why no auth?**  
Explicitly out of scope per the task specification. The architecture supports adding a `@UseGuards(JwtAuthGuard)` decorator at controller or route level when needed.
