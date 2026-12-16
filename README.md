# Multicloud DevSecOps Platform

[![Lint](https://github.com/MilanObrenovic/multicloud-devsecops-platform/actions/workflows/lint.yml/badge.svg?branch=main)](https://github.com/MilanObrenovic/multicloud-devsecops-platform/actions/workflows/lint.yml)
[![Monolith](https://github.com/MilanObrenovic/multicloud-devsecops-platform/actions/workflows/monolith.yml/badge.svg?branch=main)](https://github.com/MilanObrenovic/multicloud-devsecops-platform/actions/workflows/monolith.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-fe5196.svg)](https://www.conventionalcommits.org/en/v1.0.0/)
[![pre-commit](https://img.shields.io/badge/pre--commit-enabled-brightgreen?logo=pre-commit)](https://pre-commit.com/)

> Production-grade DevSecOps platform for **Quill**, a notes app used as the reference workload.
> Quill ships as a monolith and as microservices, deployed to AWS, Azure and GCP.

🚧 **Work in progress.** The platform is built in phases, starting with AWS. See the [roadmap](#roadmap)
for current status. Development happens on feature branches and lands through pull requests.

## Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Technology](#technology)
- [Security](#security)
- [Repository layout](#repository-layout)
- [Architecture decisions](#architecture-decisions)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Overview

This repository shows how to build, secure, deliver and operate one application on three cloud
providers with a single, consistent platform:

- **One workload, two architectures.** Quill is built as a Next.js monolith and as microservices,
  sharing the same REST API contract ([ADR-0004](docs/adr/0004-ship-quill-as-monolith-and-microservices.md)).
- **Three clouds, one interface.** Infrastructure modules for AWS, Azure and GCP expose the same
  inputs and outputs, so everything above the infrastructure layer is identical.
- **Terraform and OpenTofu.** Shared modules are tested with both tools
  ([ADR-0003](docs/adr/0003-support-terraform-and-opentofu.md)).
- **Secure by default.** No long-lived cloud credentials, signed artifacts, policy as code at
  every stage, and admission control in the clusters.
- **Everything as code.** Infrastructure, configuration, pipelines, policies, dashboards and
  documentation are versioned and reviewed in pull requests.

## Architecture

| View | Description |
|------|-------------|
| [System context](docs/architecture/system-context.md) | Quill, its users and the external systems it depends on |
| [Monolith](docs/architecture/monolith.md) | Next.js monolith on serverless containers, delivered by Jenkins |
| [Microservices](docs/architecture/microservices.md) | Services on Kubernetes, delivered with GitHub Actions and Argo CD |
| [Delivery pipeline](docs/architecture/delivery-pipeline.md) | From pull request to canary release, with security gates |

```mermaid
flowchart LR
    dev(["Engineer"]) -- "Pull request" --> gh["GitHub"]
    gh --> gha["GitHub Actions<br/>microservices"]
    gh --> jenkins["Jenkins<br/>monolith"]
    gha --> gitops["GitOps config"] --> argo["Argo CD"]
    argo --> eks["EKS"] & aks["AKS"] & gke["GKE"]
    jenkins --> ecs["ECS on Fargate"] & aca["Container Apps"] & run["Cloud Run"]
```

### Deployment targets

| | AWS | Azure | GCP |
|---|---|---|---|
| **Monolith** | Amazon ECS on Fargate | Azure Container Apps | Cloud Run |
| **Microservices** | Amazon EKS | Azure Kubernetes Service | Google Kubernetes Engine |
| **IaC tool** | Terraform | Terraform | OpenTofu |

## Technology

| Area | Tools |
|------|-------|
| Cloud providers | AWS, Azure, GCP |
| Application | Next.js, TypeScript, Bun, Drizzle ORM, TanStack Query, shadcn/ui, Tailwind CSS, Go, PostgreSQL, OpenAPI |
| Containers and orchestration | Docker, Kubernetes, Helm, Kustomize, Gateway API |
| Infrastructure as code | Terraform, OpenTofu, Terragrunt, Packer |
| Configuration management | Ansible, Molecule |
| CI/CD and GitOps | GitHub Actions, Jenkins, Argo CD, Argo Rollouts |
| Observability | OpenTelemetry, Prometheus, Grafana, Loki, Tempo, Datadog |
| Security | OIDC federation, workload identity, External Secrets Operator, SOPS, cosign, SBOMs, Kyverno, OPA/Conftest, Falco |
| Testing | Vitest, Testing Library, MSW, Testcontainers, Playwright, axe-core, Terratest, k6 |
| Cost | Infracost |
| AI-assisted engineering | AGENTS.md, Claude Code hooks, skills and permission policies |

Each tool is introduced in its own pull request. Significant choices are explained in an
[architecture decision record](docs/adr/README.md).

## Security

Security controls are applied at every stage of delivery rather than at the end:

| Stage | Controls |
|-------|----------|
| Commit | pre-commit hooks, secret scanning, Conventional Commits, tests required for changed code |
| Pull request | Static analysis, dependency and IaC scanning, policy as code on Terraform plans |
| Build | Minimal base images, SBOM generation, vulnerability scanning |
| Release | Keyless image signing and build provenance |
| Deploy | Admission control: signature verification and Pod Security Standards |
| Runtime | Network policies, mTLS between services, runtime threat detection |
| Access | OIDC federation from CI to every cloud; workload identity for pods; no static keys |

Details are in the [delivery pipeline](docs/architecture/delivery-pipeline.md#security-gates). Findings
are triaged as described in [vulnerability management](docs/security/vulnerability-management.md). To
report a vulnerability, see [SECURITY.md](SECURITY.md).

## Repository layout

The repository is a monorepo organised by concern rather than by cloud
([ADR-0002](docs/adr/0002-use-a-monorepo.md)). Directories are added as each phase is delivered.

```text
.
├── apps/          # Quill monolith and microservices
├── infra/         # Terraform/OpenTofu modules and live environments per cloud
├── ansible/       # Configuration management for VMs (Jenkins, runners, bastion)
├── platform/      # Cluster add-ons: Argo CD, observability, security, networking
├── deploy/        # Helm charts and per-environment values (GitOps source)
├── ci/            # Jenkins pipelines and shared library
├── tests/         # Load, chaos and end-to-end tests
└── docs/          # Architecture, ADRs and runbooks
```

## Architecture decisions

| ADR | Decision |
|-----|----------|
| [0001](docs/adr/0001-record-architecture-decisions.md) | Record architecture decisions |
| [0002](docs/adr/0002-use-a-monorepo.md) | Use a monorepo |
| [0003](docs/adr/0003-support-terraform-and-opentofu.md) | Support both Terraform and OpenTofu |
| [0004](docs/adr/0004-ship-quill-as-monolith-and-microservices.md) | Ship Quill as both a monolith and microservices |
| [0005](docs/adr/0005-deliver-aws-first-then-azure-and-gcp.md) | Deliver AWS first, then Azure and GCP |
| [0006](docs/adr/0006-govern-ai-coding-agents-with-deterministic-guardrails.md) | Govern AI coding agents with deterministic guardrails |
| [0007](docs/adr/0007-use-bun-drizzle-and-tanstack-query-for-quill.md) | Use Bun, Drizzle ORM and TanStack Query for Quill |
| [0008](docs/adr/0008-test-strategy-for-quill.md) | Test strategy for Quill |
| [0009](docs/adr/0009-secure-the-container-supply-chain.md) | Secure the container supply chain |

## Roadmap

Delivered in phases ([ADR-0005](docs/adr/0005-deliver-aws-first-then-azure-and-gcp.md)).

- [x] Repository governance: license, security policy, contribution guidelines, pre-commit hooks
- [x] Architecture documentation and decision records
- [x] Guardrails for AI coding agents: shared instructions, lint-on-edit hooks, permission policies, required tests
- [x] Quill monolith: notes REST API, OpenAPI contract, PostgreSQL with Drizzle, TanStack Query UI with infinite scroll
- [x] Quill monolith tests: unit, component, integration (Testcontainers) and end to end (Playwright, axe) with a coverage gate
- [ ] Quill monolith: OIDC sign-in, attachments and search
- [x] CI for the monolith: tests, distroless image, Trivy scans, SBOM, provenance attestations and keyless signing
- [ ] **Phase 1 – AWS:** network, ECS on Fargate, EKS, data services, OIDC federation
- [ ] Quill microservices and Helm charts
- [ ] GitOps with Argo CD and progressive delivery with Argo Rollouts
- [ ] Observability: OpenTelemetry, Prometheus, Grafana, Loki, Tempo, Datadog
- [ ] Jenkins pipeline for the monolith, with controllers and agents configured by Ansible
- [ ] **Phase 2 – Azure:** AKS and Azure Container Apps
- [ ] **Phase 3 – GCP:** GKE and Cloud Run with OpenTofu state encryption

## Contributing

Contributions follow the workflow in [CONTRIBUTING.md](CONTRIBUTING.md): feature branches,
Conventional Commits and pull requests. Please read the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

Licensed under the [Apache License 2.0](LICENSE).
