# ADR-0006: Govern AI coding agents with deterministic guardrails

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

AI coding agents are now a standard part of engineering work, including for
infrastructure as code, pipelines and Kubernetes manifests. They are fast, but
in this domain a plausible-looking mistake is costly: a public bucket, a wildcard
IAM policy, an unpinned action or an `apply` against the wrong account.

Instructions in prompts alone are not enough to prevent this. An agent can
misread or ignore guidance, and its output often looks correct whether or not it is.

## Decision

We will treat AI agents as contributors that work inside a **verification loop**
enforced by tooling, not by trust:

1. **Shared instructions.** [`AGENTS.md`](../../AGENTS.md) holds the project rules in
   the cross-agent format; [`CLAUDE.md`](../../CLAUDE.md) imports it and adds
   tool-specific notes. Both are versioned and reviewed like code.
2. **Lint on every edit.** A `PostToolUse` hook runs the relevant linters and scanners
   (for example `terraform fmt`, `tflint`, `checkov`, `actionlint`, `zizmor`, `hadolint`)
   on each file the agent writes, and feeds failures straight back to the agent
   to fix.
3. **Hard limits.** Shared permission rules deny applying or destroying infrastructure,
   changing live clusters, bypassing git hooks, force-pushing and reading secret files.
   Cloud CLIs and pushes require human confirmation.
4. **Repeatable procedures.** Project skills in `.claude/skills/` give step-by-step
   checklists for recurring tasks such as writing a Terraform module or a workflow.
5. **Human approval stays the final gate.** Agent work lands only through pull
   requests, the same CI checks and the same review as any other change.

## Alternatives considered

| Option | Pros | Cons |
|--------|------|------|
| No AI agents | No new risk | Gives up a large productivity gain |
| Agents with prompt instructions only | Simple | Nothing enforces the rules; mistakes are caught late, if at all |
| Agents inside a deterministic verification loop | Fast feedback; rules enforced by tools; same review bar as humans | Hook and policy configuration to maintain |

## Consequences

- Mistakes are caught when the file is written, not in CI or production.
- The same linters run in three places (edit hook, pre-commit, CI), so the rules
  cannot drift between local and automated checks.
- The guardrails are tool-specific in places; adopting another agent means adding
  its equivalent configuration, while `AGENTS.md` stays shared.
