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
| Build | Vulnerability scanning | Critical vulnerabilities with an available fix |
| Build | SBOM generation | – (published as an artifact) |
| Release | Image signing and provenance | Signing fails |
| Deploy | Admission control | The image is unsigned or the pod spec is insecure |
| Runtime | Runtime threat detection | – (alerts on suspicious behaviour) |

Tools for each stage are introduced in their own pull requests, each with an ADR
where the choice is significant.
