# ADR-0003: Support both Terraform and OpenTofu

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

In August 2023 HashiCorp moved Terraform from the Mozilla Public License (MPL 2.0)
to the Business Source License (BSL 1.1). The community forked the last MPL-licensed
version as OpenTofu, which is developed under the Linux Foundation.

Both tools remain widely used. Many organisations still run Terraform, while others
have migrated to OpenTofu for licensing reasons or for features that Terraform does
not offer, such as client-side state encryption. A platform team should be able to
work with either, and modules should not lock consumers into one tool.

## Decision

We will write infrastructure modules in the subset of HCL that both tools support,
and verify that compatibility continuously:

- Every module under `infra/modules/` is validated and tested with **both**
  `terraform` and `tofu` in a CI matrix.
- The AWS and Azure live environments are applied with **Terraform**.
- The GCP live environments are applied with **OpenTofu**, using its client-side
  **state encryption** backed by Cloud KMS.
- Tool-specific features are allowed only in the live configuration, never in
  shared modules.

## Alternatives considered

| Option | Pros | Cons |
|--------|------|------|
| Terraform only | Largest ecosystem, HCP Terraform integration | BSL licence; no client-side state encryption |
| OpenTofu only | Open source licence; state encryption | Excludes teams standardised on Terraform |
| Both, with shared compatible modules | Portable modules; demonstrates both toolchains | CI matrix cost; must avoid divergent features in modules |

## Consequences

- Modules stay portable between the two tools.
- CI runs module validation and tests twice.
- If the tools diverge so far that a shared subset is impractical, this decision
  will be revisited in a new ADR.
