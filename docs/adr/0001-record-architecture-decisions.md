# ADR-0001: Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

This platform spans three cloud providers, two application architectures and a
large toolchain. Many choices have reasonable alternatives, and the reasoning
behind them is easily lost once the code is written. Reviewers and future
contributors need to understand *why* the platform looks the way it does, not
only *what* it contains.

## Decision

We will record significant architecture decisions as Architecture Decision Records
(ADRs), following the format described by Michael Nygard.

- ADRs live in `docs/adr/`, numbered sequentially (`NNNN-title-in-kebab-case.md`).
- New ADRs start from [`0000-template.md`](0000-template.md).
- An ADR is added in the same pull request as the change it describes.
- Accepted ADRs are not rewritten. A changed decision gets a new ADR that
  supersedes the old one, and the old ADR's status is updated.

## Alternatives considered

| Option | Pros | Cons |
|--------|------|------|
| Wiki pages | Easy to edit | Drift from the code, not reviewed in pull requests |
| Comments in code | Close to the implementation | Scattered, cannot capture cross-cutting decisions |
| No formal records | No overhead | Reasoning is lost; decisions get re-litigated |

## Consequences

- Decisions are reviewed together with the code in pull requests.
- The history of the platform's design is visible in version control.
- Writing an ADR adds a small amount of work to significant changes.
