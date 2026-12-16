# ADR-0007: Use Bun, Drizzle ORM and TanStack Query for Quill

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

Quill's TypeScript applications need a package manager and script runner, a way to
access PostgreSQL with typed queries and versioned migrations, and a client-side data
layer that handles caching, pagination and mutations without hand-written state code.

## Decision

- **Bun** is the package manager and script runner for every TypeScript project
  (`bun install`, `bun run`, `bunx`). `bun.lock` is committed; npm, yarn and pnpm
  lockfiles are not. Next.js itself runs on Node.js, its supported production runtime.
- **Drizzle ORM** defines the database schema in TypeScript (`src/db/schema.ts`).
  `drizzle-kit generate` produces SQL migrations that are reviewed and committed, and
  they are applied by a runner that holds a Postgres advisory lock, so concurrent
  runs from several replicas or pipeline jobs are safe.
- **TanStack Query** manages server state in the browser:
  - The first page of notes is prefetched in a Server Component and hydrated into the
    client cache, so the page renders without a loading round trip.
  - Further pages load through `useInfiniteQuery` with cursor pagination and infinite
    scroll, with a "Load more" button as an accessible fallback.
  - Mutations update the cache optimistically and roll back on failure, then
    revalidate against the server.
  - Client errors (4xx) are not retried; server and network errors are.

## Alternatives considered

| Option | Pros | Cons |
|--------|------|------|
| npm / pnpm | Ubiquitous / fast and strict | Slower installs (npm); Bun also runs TypeScript scripts directly |
| Raw SQL with `pg` | No abstraction | Untyped results; migrations and schema drift managed by hand |
| Prisma | Mature, popular | Separate schema language and query engine; heavier runtime |
| Drizzle ORM | Schema in TypeScript, SQL-like queries, generated SQL migrations, thin runtime | Younger ecosystem |
| `useEffect` + `fetch` | No dependency | Caching, deduplication, retries, pagination and optimistic updates re-implemented by hand |
| SWR | Small | Weaker mutation and infinite query support |
| TanStack Query | Caching, infinite queries, optimistic updates, SSR hydration, devtools | Additional client dependency |

## Consequences

- Database types flow from the schema to the API without manual mapping.
- Schema changes are reviewed as generated SQL in pull requests.
- Server-only modules are marked with `server-only`, so importing database code into
  a Client Component fails the build instead of leaking into the browser bundle.
- CI and container images must install Bun to build the applications.
