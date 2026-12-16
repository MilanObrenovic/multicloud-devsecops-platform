# ADR-0008: Test strategy for Quill

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

Quill is built partly by AI coding agents ([ADR-0006](0006-govern-ai-coding-agents-with-deterministic-guardrails.md))
and ships as a monolith and as microservices ([ADR-0004](0004-ship-quill-as-monolith-and-microservices.md)).
Code that compiles and looks right is not evidence that it works. Each layer, from pure
functions to the browser, needs tests that are fast enough to run on every change, and
the rule "code changes come with test changes" must be enforced by tooling rather than
by reviewers remembering to ask.

## Decision

Test at the lowest layer that can catch a defect, with four layers:

| Layer | Monolith (TypeScript) | Microservices (Go) | Runs |
|-------|----------------------|--------------------|------|
| Unit | Vitest, node environment | `go test`, table-driven, `httptest` | Every commit, in seconds |
| Component | Vitest + jsdom, Testing Library, MSW for the network | Web front end: same as the monolith | Every commit |
| Integration | Vitest + Testcontainers PostgreSQL 18: repository, migrations, route handlers end to end | `testcontainers-go`, `//go:build integration` | Every pull request |
| End to end | Playwright against the production build, desktop and mobile Chromium; axe-core WCAG 2.2 AA scans in light and dark mode | Cross-service journeys in `tests/e2e/` | Every pull request |

- Tests sit next to the code they test, so a missing test is visible in the file tree.
- The monolith's Vitest coverage gate is 95% of lines, statements and functions and 85% of
  branches. Vendored shadcn/ui components, pages and type-only modules are excluded from
  coverage and covered by end-to-end tests instead.
- Enforcement:
  - `scripts/require-tests.sh` maps each source file to the test files that can satisfy it.
  - pre-commit runs it on every commit: a source file without a test is rejected.
  - A Claude Code Stop hook runs it on the agent's uncommitted changes: the agent cannot
    finish while code changed and its test did not.
  - `.require-tests-ignore` lists the only exemptions, each with a reason.

## Alternatives considered

| Option | Pros | Cons |
|--------|------|------|
| Jest | Widespread | Slower; ESM and TypeScript need extra configuration |
| Vitest | Fast, native ESM and TypeScript, one runner for unit, component and integration projects | Younger |
| Mocking the database in all tests | Fast, no Docker | Misses SQL, constraint and migration defects |
| Shared test database | No container start-up | Tests interfere; state leaks between runs |
| Cypress | Good developer experience | No mobile emulation or multi-tab support; slower in CI |
| Coverage gate only | Simple | High coverage can still miss the changed code; does not stop untested changes |

## Consequences

- Integration and end-to-end tests need Docker and a browser in CI.
- The suite catches defects reviewers miss. Its first run found a WCAG AA contrast failure
  in the destructive button style, which was fixed in the theme tokens.
- A change that truly needs no test change (a comment, a rename) passes the Stop hook on the
  agent's second attempt, with a stated reason that reviewers can check.
