# Quill monolith

The monolith variant of Quill: a Next.js application whose REST API is implemented
as route handlers. It implements the shared [Quill API contract](../openapi/quill-api.yaml).
See [ADR-0004](../../docs/adr/0004-ship-quill-as-monolith-and-microservices.md) and the
[architecture view](../../docs/architecture/monolith.md).

## Stack

- Next.js (App Router) and React, TypeScript
- UI built entirely from [shadcn/ui](https://ui.shadcn.com) components (Base UI) and Tailwind CSS,
  with light and dark themes following the system setting
- PostgreSQL through `pg`, with parameterised queries only
- Request validation with Zod; errors as RFC 9457 Problem Details
- Vitest for unit and route handler tests

## Run locally

Requires Node.js 24 or later and Docker.

```bash
cp .env.example .env.local
docker compose up -d --wait            # PostgreSQL on 127.0.0.1:5432
npm ci
npm run db:migrate
npm run dev                             # http://localhost:3000
```

`npm run db:migrate` reads `DATABASE_URL` from `.env.local` when it exists. Variables
already set in the environment take precedence, which is how pipelines and deployed
environments provide it.

## API

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/v1/notes?limit=&cursor=` | List notes, newest first, with cursor pagination |
| `POST` | `/api/v1/notes` | Create a note |
| `GET` | `/api/v1/notes/{id}` | Get a note |
| `PATCH` | `/api/v1/notes/{id}` | Update a note's title or content |
| `DELETE` | `/api/v1/notes/{id}` | Delete a note |
| `GET` | `/api/health/live` | Liveness probe |
| `GET` | `/api/health/ready` | Readiness probe (checks the database) |

```bash
curl -s -X POST localhost:3000/api/v1/notes \
  -H 'Content-Type: application/json' \
  -d '{"title":"First note","content":"Hello from Quill"}'
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Design notes

- **Keyset pagination.** Cursors encode `(created_at, id)` at full database precision,
  so pages stay stable while notes are added and never skip or repeat rows.
- **Input limits.** Request bodies are capped at 512 KB, read as a stream and cut off at
  the limit, so a client cannot exhaust memory with a body that has no `Content-Length`.
- **Errors.** Unexpected errors are logged server-side and returned as a generic 500
  without internal details.
- **Migrations.** Plain SQL files applied in order, each in a transaction, guarded by a
  Postgres advisory lock so concurrent runs are safe.
- **Authentication** is not implemented yet; it is added in a later change with OIDC sign-in.
