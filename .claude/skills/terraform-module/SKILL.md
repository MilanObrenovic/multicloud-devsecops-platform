---
name: terraform-module
description: Create or change a Terraform/OpenTofu module under infra/modules/. Use when adding a new cloud module (network, cluster, database, storage, identity) or modifying an existing one's inputs, outputs or resources.
---

# Terraform / OpenTofu module

Modules live in `infra/modules/<cloud>/<name>/` and must work with both Terraform and
OpenTofu ([ADR-0003](../../../docs/adr/0003-support-terraform-and-opentofu.md)).

## 1. Design the interface first

- Check whether the same module exists for another cloud. If it does, match its input
  and output names so the layers above stay cloud-agnostic.
- Keep inputs minimal. Prefer secure defaults over flags that turn security off.

## 2. File layout

```text
infra/modules/<cloud>/<name>/
├── README.md        # purpose, usage example, inputs and outputs
├── versions.tf      # required_version and required_providers, pinned with ~>
├── variables.tf     # every variable: type, description, validation where possible
├── main.tf          # resources
├── outputs.tf       # every output: description; sensitive = true for secrets
└── tests/
    └── <name>.tftest.hcl
```

## 3. Security checklist

- [ ] Encryption at rest with a customer-managed key where the service supports it
- [ ] Encryption in transit enforced (TLS only)
- [ ] No public access by default (network, storage, endpoints)
- [ ] IAM scoped to specific actions and resources; no `*`
- [ ] Logging and audit enabled on the resource
- [ ] Deletion protection on stateful resources, controlled by a variable
- [ ] Tags or labels include `project`, `environment` and `managed-by`

## 4. Verify

Run these and fix every finding:

```bash
cd infra/modules/<cloud>/<name>
terraform fmt -check -recursive
terraform init -backend=false && terraform validate && terraform test
tofu init -backend=false && tofu validate && tofu test
tflint
checkov --quiet --compact -d .
```

## 5. Finish

- Update the module README (inputs, outputs, example).
- Never run `apply`. Summarise what the module creates in the pull request.
