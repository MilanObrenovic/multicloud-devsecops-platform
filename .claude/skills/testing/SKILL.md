---
name: testing
description: Write or update tests for Quill application code. Use whenever you create or change a component, hook, route handler, repository, library module or Go package under apps/, or when a check reports a missing test.
---

# Testing Quill

Every change to application code ships with tests in the same piece of work
([ADR-0008](../../../docs/adr/0008-test-strategy-for-quill.md)). The Stop hook and
pre-commit fail when a source file has no matching test change.

## 1. Pick the layer

| What changed | Layer | File |
|--------------|-------|------|
| Pure logic: validation, cursors, problem details, helpers | Unit | `name.test.ts` next to the file |
| Route handler (request parsing, status codes, error mapping) | Unit, repository mocked | `route.test.ts` |
| SQL, constraints, migrations, a handler's full path to the database | Integration, real PostgreSQL | `name.int.test.ts` |
| React component or hook | Component (jsdom, Testing Library, MSW) | `name.test.tsx` / `use-name.test.ts` |
| A user journey across pages, accessibility, SSR, real browser behaviour | End to end (Playwright) | `apps/<app>/e2e/*.spec.ts` |
| Go handler or package (microservices) | Unit, table-driven, `net/http/httptest` | `name_test.go` |
| Go repository against PostgreSQL | Integration, `testcontainers-go`, `//go:build integration` | `name_integration_test.go` |

Test at the lowest layer that can catch the bug; add an end-to-end test only for
behaviour that needs a real browser or the full stack.

## 2. Write it

- Test behaviour through the public interface, not implementation details.
- Components: query by role and accessible name (`getByRole("button", { name: ... })`),
  drive them with `userEvent`, and mock the network with MSW handlers, never `fetch` stubs.
  Use `renderWithProviders` and the fixtures in `src/test/`.
- Cover the failure paths: validation errors, 404, 500 masking, rollback of optimistic
  updates, an unavailable database.
- Integration tests rely on `src/test/setup-integration.ts`, which empties tables before
  each test. Never point tests at a shared or deployed database.
- End-to-end tests use the fixtures in `e2e/fixtures.ts` to reset and seed data through
  the API; locate elements by role, never by CSS class.
- No sleeps to wait for state: use `findBy*`, `waitFor` or Playwright's auto-waiting `expect`.

## 3. Run it

```bash
bun run test               # unit + component
bun run test:integration   # needs Docker (Testcontainers)
bun run test:coverage      # all Vitest projects, fails under the coverage thresholds
bun run test:e2e           # needs the database from compose.yaml
go test ./...              # Go services
go test -tags integration ./...
```

## 4. Exemptions

Only for files tested another way (vendored shadcn/ui, pages covered by e2e,
type-only modules). Add a glob with a reason to `.require-tests-ignore`; never use it to
skip a test that is merely inconvenient.
