# System context

C4 level 1: Quill and the people and systems it interacts with.

```mermaid
flowchart TB
    user(["👤 User<br/>Writes, shares and searches notes"])
    engineer(["👤 Platform engineer<br/>Changes code, infrastructure and policies"])

    quill["<b>Quill</b><br/>Multi-user notes application<br/>with attachments, search and notifications"]

    idp["Identity provider<br/>OIDC sign-in"]
    email["Email delivery service<br/>Sends notifications"]
    github["GitHub<br/>Source code, CI, pull requests"]
    clouds["AWS · Azure · GCP<br/>Compute, data, networking, security"]
    obs["Observability backends<br/>Grafana stack · Datadog"]

    user -- "Uses (HTTPS)" --> quill
    quill -- "Authenticates users with" --> idp
    quill -- "Sends email through" --> email
    engineer -- "Opens pull requests on" --> github
    github -- "Builds, scans and deploys to" --> clouds
    clouds -- "Hosts" --> quill
    quill -- "Sends traces, metrics and logs to" --> obs
```

## Actors and systems

| Element | Description |
|---------|-------------|
| User | Signs in and manages their own notes, attachments and shares. |
| Platform engineer | Changes the platform only through pull requests; no manual changes in cloud consoles. |
| Identity provider | OIDC provider for user sign-in. Tokens are validated at the edge and in each service. |
| Email delivery service | Delivers notification emails (for example, when a note is shared). |
| GitHub | Hosts the code and runs CI. Authenticates to the clouds with OIDC federation, without long-lived keys. |
| AWS, Azure, GCP | Run identical deployments of Quill, provisioned with Terraform and OpenTofu. |
| Observability backends | Receive OpenTelemetry data. The same instrumentation exports to both backends. |
