# ADR-0004: Ship Quill as both a monolith and microservices

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

The platform needs a reference workload that exercises real infrastructure concerns:
authentication, a relational database, object storage, search, asynchronous messaging
and multiple services that must be built, secured, deployed and observed.

**Quill**, a multi-user notes application with attachments, search and notifications,
covers these concerns while staying small enough to understand quickly.

Monoliths and microservices place very different demands on a platform. Neither
architecture is universally better; the right choice depends on team size, scale
and operational maturity.

## Decision

We will build Quill in two variants that share the same REST API contract (OpenAPI):

| | Monolith | Microservices |
|---|---|---|
| Code | One Next.js application; the REST API is implemented as route handlers | Next.js frontend plus `notes-api`, `attachments`, `search` and `notifications` (Go) services |
| Runtime | Serverless containers: Amazon ECS on Fargate, Azure Container Apps, Google Cloud Run | Kubernetes: Amazon EKS, Azure AKS, Google GKE |
| Delivery | Jenkins pipeline | GitHub Actions for CI, Argo CD for GitOps delivery |
| Messaging | In-process | Queue-based events between services |

## Alternatives considered

| Option | Pros | Cons |
|--------|------|------|
| Monolith only | Simple; cheapest to run | Does not exercise service-to-service networking, mTLS or distributed tracing |
| Microservices only | Exercises the full platform | Hides the trade-off; most real systems start as monoliths |
| Both variants with a shared API contract | Shows each architecture with the delivery model that suits it; enables direct comparison | More code to maintain |

## Consequences

- Each delivery toolchain is used where it naturally fits, instead of being forced
  onto the same workload.
- The shared OpenAPI contract keeps both variants functionally equivalent and allows
  the same API tests to run against either.
- Maintaining two variants increases application code, so the business logic is
  kept deliberately small.
