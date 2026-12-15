# Monolith variant

C4 level 2: containers of the monolith deployment on a single cloud provider.
See [ADR-0004](../adr/0004-ship-quill-as-monolith-and-microservices.md) for why both
variants exist.

```mermaid
flowchart LR
    user(["👤 User"])

    subgraph cloud["Cloud provider"]
        edge["CDN + WAF"]

        subgraph runtime["Serverless container runtime"]
            app["<b>Quill monolith</b><br/>Next.js UI + REST API<br/>(route handlers)"]
            otel["OpenTelemetry<br/>Collector"]
        end

        db[("PostgreSQL<br/>managed")]
        bucket[("Object storage<br/>attachments")]
        secrets["Secrets manager"]
        kms["Key management"]
    end

    backends["Grafana stack · Datadog"]

    user -- "HTTPS" --> edge --> app
    app -- "SQL over TLS" --> db
    app -- "Presigned URLs" --> bucket
    app -. "Reads secrets via<br/>workload identity" .-> secrets
    kms -. "Encrypts" .-> db
    kms -. "Encrypts" .-> bucket
    app -- "OTLP" --> otel --> backends
```

## Mapping per cloud provider

| Component | AWS | Azure | GCP |
|-----------|-----|-------|-----|
| CDN + WAF | CloudFront + AWS WAF | Azure Front Door + WAF | Cloud CDN + Cloud Armor |
| Container runtime | Amazon ECS on Fargate | Azure Container Apps | Cloud Run |
| PostgreSQL | Amazon RDS for PostgreSQL | Azure Database for PostgreSQL – Flexible Server | Cloud SQL for PostgreSQL |
| Object storage | Amazon S3 | Azure Blob Storage | Cloud Storage |
| Secrets manager | AWS Secrets Manager | Azure Key Vault | Secret Manager |
| Key management | AWS KMS | Azure Key Vault (keys) | Cloud KMS |
| Workload identity | ECS task role | Managed identity | Service account |

## Delivery

The monolith is built, scanned, signed and deployed by a **Jenkins** pipeline. Jenkins
runs on Kubernetes agents and is configured as code (JCasC). Infrastructure is
provisioned with Terraform (AWS, Azure) and OpenTofu (GCP).
