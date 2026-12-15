# ADR-0002: Use a monorepo

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

The platform contains application code, infrastructure as code for three cloud
providers, configuration management, Kubernetes manifests, GitOps configuration,
CI/CD pipelines and security policies.

Most of these assets are shared across clouds: the application, container images,
Helm charts, pipelines, policies and observability configuration are identical
whether the workload runs on AWS, Azure or GCP. Only the infrastructure modules
and a small set of environment values are cloud-specific.

## Decision

We will keep the platform in a single repository, organised by concern
(`apps/`, `infra/`, `ansible/`, `deploy/`, `platform/`, `docs/`) rather than by
cloud provider.

Ownership boundaries are expressed with `CODEOWNERS`, and CI workflows use path
filters so that a change only triggers the pipelines it affects.

## Alternatives considered

| Option | Pros | Cons |
|--------|------|------|
| One repository per cloud provider | Clear per-cloud separation | Duplicates the application, charts, pipelines and policies three times; copies drift |
| Split by lifecycle (app / platform / gitops) | Mirrors many production organisations; separates access and change frequency | More coordination overhead; harder to follow end to end |
| Monorepo | Single source of truth; atomic cross-cutting changes; easy to review end to end | Requires path-filtered CI and clear ownership to scale |

## Consequences

- Cross-cutting changes (for example, a new security policy applied to every
  cloud) land in one pull request.
- GitOps bot commits and application commits share a history; CI must ignore
  changes that do not affect a given pipeline.
- The repository can later be split by lifecycle, or reusable Terraform modules
  extracted into versioned repositories, without changing the directory layout
  inside each concern. Such a split would be recorded in a new ADR.
