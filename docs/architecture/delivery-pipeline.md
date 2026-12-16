# Delivery pipeline

How a change to a microservice moves from a pull request to production. Every step
is automated; engineers do not change cloud resources or clusters by hand.

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Engineer
    participant GH as GitHub
    participant CI as GitHub Actions
    participant Reg as Container registry
    participant Git as GitOps config (deploy/)
    participant Argo as Argo CD
    participant K8s as Kubernetes
    participant AR as Argo Rollouts

    Dev->>GH: Open pull request
    GH->>CI: Trigger checks
    CI->>CI: Lint, unit tests, SAST, secret scan, IaC scan
    CI-->>GH: Report status checks
    Dev->>GH: Merge after review
    GH->>CI: Trigger release
    CI->>CI: Build image, generate SBOM, scan for vulnerabilities
    CI->>Reg: Push image (immutable digest)
    CI->>Reg: Sign image and attach provenance (keyless)
    CI->>Git: Update image digest for the environment
    Argo->>Git: Detect change
    Argo->>K8s: Sync manifests
    K8s->>K8s: Admission policies verify signature and pod security
    K8s->>AR: Start canary
    AR->>AR: Shift traffic stepwise, analyse error rate and latency
    alt Metrics within SLO
        AR->>K8s: Promote to 100%
    else Metrics breach SLO
        AR->>K8s: Roll back automatically
    end
```

## Security gates

| Stage | Control | Fails the pipeline when |
|-------|---------|-------------------------|
| Pull request | Static analysis (SAST) | High-severity findings |
| Pull request | Secret scanning | Any secret is detected |
| Pull request | IaC scanning and policy as code | A policy is violated (for example, a public bucket) |
| Build | Vulnerability scanning | High or critical vulnerabilities with an available fix |
| Build | SBOM generation | – (published as an artifact) |
| Release | Image signing and provenance | Signing fails |
| Deploy | Admission control | The image is unsigned or the pod spec is insecure |
| Runtime | Runtime threat detection | – (alerts on suspicious behaviour) |

Tools for each stage are introduced in their own pull requests, each with an ADR
where the choice is significant.

## Implemented today: Quill monolith

The monolith pipeline ([`monolith.yml`](../../.github/workflows/monolith.yml)) implements
the build and release stages; see [ADR-0009](../adr/0009-secure-the-container-supply-chain.md).

| Stage | Tooling |
|-------|---------|
| Every pull request | pre-commit in CI: gitleaks, actionlint, zizmor, hadolint, required tests ([`lint.yml`](../../.github/workflows/lint.yml)) |
| Every pull request | `CI passed` gate: the full monolith pipeline runs on every pull request, whatever it changes, and the gate passes only if every job succeeded; with `pre-commit`, the required status checks for merging and auto-merge |
| Every pull request | Lint, type check, unit, component and integration tests with a coverage gate; Playwright end-to-end and accessibility tests |
| Every pull request | Image build and Trivy scan (vulnerabilities, secrets, misconfigurations) |
| Merge to `main` | Push to GHCR, Trivy gate on the pushed digest, SARIF to code scanning |
| Merge to `main` | Syft SPDX SBOM; SLSA provenance and SBOM attestations; cosign keyless signature |
| Weekly | Dependabot updates for actions, base image digests and packages, after a 7-day cooldown; patch and minor updates auto-merge once the required checks pass, majors and updates with maintainer changes wait for review ([`dependabot-auto-merge.yml`](../../.github/workflows/dependabot-auto-merge.yml)) |
