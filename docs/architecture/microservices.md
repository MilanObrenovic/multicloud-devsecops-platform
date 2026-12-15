# Microservices variant

C4 level 2: containers of the microservices deployment on a single Kubernetes cluster.
See [ADR-0004](../adr/0004-ship-quill-as-monolith-and-microservices.md) for why both
variants exist.

```mermaid
flowchart LR
    user(["👤 User"])

    subgraph cloud["Cloud provider"]
        edge["CDN + WAF"]

        subgraph k8s["Kubernetes cluster"]
            gw["Gateway<br/>(Kubernetes Gateway API)"]

            subgraph svc["Application namespace · mTLS between services"]
                web["<b>web</b><br/>Next.js UI"]
                notes["<b>notes-api</b><br/>Notes, sharing"]
                attach["<b>attachments</b><br/>Upload, download"]
                search["<b>search</b><br/>Full-text indexing"]
                notify["<b>notifications</b><br/>Go · email events"]
            end

            otel["OpenTelemetry<br/>Collector"]
        end

        queue[["Message queue"]]
        notesdb[("PostgreSQL<br/>notes")]
        searchdb[("PostgreSQL<br/>search index")]
        bucket[("Object storage")]
    end

    backends["Grafana stack · Datadog"]

    user -- "HTTPS" --> edge --> gw
    gw --> web
    gw -- "/api/notes" --> notes
    gw -- "/api/attachments" --> attach
    gw -- "/api/search" --> search

    notes --> notesdb
    attach --> bucket
    search --> searchdb

    notes -- "note.created<br/>note.shared" --> queue
    queue --> search
    queue --> notify

    svc -- "OTLP" --> otel --> backends
```

## Service responsibilities

| Service | Owns | Publishes | Consumes |
|---------|------|-----------|----------|
| `web` | UI | – | – |
| `notes-api` | Notes and sharing (database) | `note.created`, `note.updated`, `note.shared` | – |
| `attachments` | Attachment metadata, object storage | `attachment.uploaded` | – |
| `search` | Search index (database) | – | `note.*` |
| `notifications` | Delivery state | – | `note.shared` |

Each service owns its data. No service reads another service's database; services
communicate only through the REST API contract and events.

## Mapping per cloud provider

| Component | AWS | Azure | GCP |
|-----------|-----|-------|-----|
| Kubernetes | Amazon EKS | Azure Kubernetes Service | Google Kubernetes Engine |
| Message queue | Amazon SQS / SNS | Azure Service Bus | Pub/Sub |
| PostgreSQL | Amazon RDS for PostgreSQL | Azure Database for PostgreSQL – Flexible Server | Cloud SQL for PostgreSQL |
| Object storage | Amazon S3 | Azure Blob Storage | Cloud Storage |
| Pod identity | EKS Pod Identity | Microsoft Entra Workload ID | GKE Workload Identity Federation |

The choice of messaging technology (managed cloud queues or an in-cluster broker)
will be recorded in a separate ADR.

## Delivery

Services are built, scanned and signed by **GitHub Actions**. **Argo CD** runs in a
management cluster and syncs each workload cluster from Git using ApplicationSets.
**Argo Rollouts** handles canary releases.
