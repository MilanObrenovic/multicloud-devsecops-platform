# ADR-0009: Secure the container supply chain

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

Quill's images will run on Kubernetes and serverless container platforms in three
clouds. Whoever deploys an image must be able to prove where it came from, what is in
it, and that it was not altered after the pipeline built it. Admission policies added
later can only enforce this if every image is signed and attested from the start. The
pipeline itself is part of the attack surface: a compromised action or base image
reaches every environment.

## Decision

**Image**

- Multi-stage build: dependencies installed with Bun, the standalone Next.js server built on
  Node.js, and a distroless runtime image (no shell, no package manager) running as a
  non-root user, with a read-only application directory.
- Base images are pinned by digest.

**Pipeline (GitHub Actions)**

- Every action is pinned to a full commit SHA. Workflows start from `permissions: {}`
  and each job requests only what it needs; publishing permissions exist only in the
  job that runs on `main`.
- Workflows are linted with actionlint and audited with zizmor, and Dockerfiles with
  hadolint, in pre-commit and again in CI.
- Pull requests build the image and scan it with Trivy (vulnerabilities, secrets,
  misconfigurations); a fixable HIGH or CRITICAL vulnerability fails the check.

**Release (push to `main`)**

1. Push the image to GitHub Container Registry and scan the pushed digest again. A
   failing scan stops the release before anything is signed.
2. Upload the full scan to GitHub code scanning.
3. Generate an SPDX SBOM with Syft.
4. Attest SLSA build provenance and the SBOM with GitHub artifact attestations, stored in
   the registry next to the image.
5. Sign the digest with cosign using keyless signing: a short-lived Sigstore certificate
   bound to the workflow's OIDC identity, recorded in the Rekor transparency log.

Deployments reference images by digest. Dependabot proposes updates to actions, base
image digests and packages after a seven-day cooldown.

## Alternatives considered

| Option | Pros | Cons |
|--------|------|------|
| Signing with a long-lived cosign key | Works offline | Key must be stored, rotated and protected; a leak allows forged signatures |
| Keyless signing (Sigstore) | No key to manage; identity tied to the workflow; public audit log | Depends on Sigstore availability |
| BuildKit's built-in SBOM and provenance | No extra steps | Unsigned by default; harder to verify with standard policy tools |
| Alpine runtime image | Small, has a shell for debugging | Shell and package manager increase attack surface; musl differences |
| Distroless runtime image | Minimal attack surface, non-root by default | No shell; debugging needs ephemeral containers |
| Grype instead of Trivy | Accurate | Trivy also covers secrets, misconfigurations and IaC in one tool |

## Consequences

- Anyone can verify an image with `cosign verify` and `gh attestation verify`, and cluster
  admission policies can require both.
- A vulnerable dependency blocks a release until it is updated or explicitly accepted
  with a documented exception.
- GHCR packages are created private; the package must be made public once to match the
  repository.
- Debugging a running container requires `kubectl debug` with an ephemeral container.
