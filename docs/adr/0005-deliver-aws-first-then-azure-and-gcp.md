# ADR-0005: Deliver AWS first, then Azure and GCP

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

Building all three cloud providers in parallel spreads effort thinly and delays the
point at which any single environment is complete: provisioned, secured, observable
and deployable through the full pipeline.

## Decision

We will deliver the platform in phases, completing each phase end to end before
starting the next:

1. **AWS:** network, EKS, ECS on Fargate, data services, identity federation,
   security controls, observability and both delivery pipelines.
2. **Azure:** the same capabilities using AKS and Azure Container Apps, reusing
   the cloud-agnostic layers (application, charts, policies, pipelines).
3. **GCP:** the same capabilities using GKE and Cloud Run, applied with OpenTofu
   (see [ADR-0003](0003-support-terraform-and-opentofu.md)).

Each cloud exposes the same module interface (inputs and outputs) so that the layers
above the infrastructure stay identical across providers.

## Alternatives considered

| Option | Pros | Cons |
|--------|------|------|
| All clouds in parallel | Multi-cloud from the start | Nothing is complete for a long time; inconsistent depth |
| One cloud only | Fastest | Does not demonstrate portability |
| Phased, AWS first | A complete reference early; later clouds validate the shared interface | Azure and GCP arrive later |

## Consequences

- A complete, working AWS environment exists early and serves as the reference
  implementation.
- Building Azure and GCP tests how portable the shared layers really are, and any
  leaks of AWS-specific assumptions surface as refactoring work.
- The roadmap in the README tracks progress per phase.
