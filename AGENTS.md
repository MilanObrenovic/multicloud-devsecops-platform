# AGENTS.md

Instructions for AI coding agents working in this repository. Human contributors
should read [CONTRIBUTING.md](CONTRIBUTING.md); the rules below apply to both.

## Project

A multi-cloud DevSecOps platform for **Quill**, a notes application shipped as a
Next.js monolith and as microservices, deployed to AWS, Azure and GCP. Read the
[README](README.md), the [architecture views](docs/architecture/) and the
[decision records](docs/adr/README.md) before making structural changes.

## Ground rules

1. **Never commit to `main`.** Work on a branch named `<type>/<scope>-<description>`
   and make small Conventional Commits, one logical change each.
2. **Plan, never apply.** Agents may run `terraform plan` / `tofu plan`, `helm template`
   and dry runs. Applying infrastructure, changing clusters or deleting cloud
   resources happens only through reviewed pipelines.
3. **No secrets in the repository or in prompts.** Do not read or create `.env` files,
   state files, real `*.tfvars` or kubeconfigs. Use `*.example` files with placeholders.
4. **Do not bypass checks.** Never use `--no-verify`, disable a hook, or suppress a
   scanner finding without a justification comment that names the finding.
5. **Record decisions.** A change that alters the architecture needs a new ADR in
   `docs/adr/`, created from the template.
6. **Do not claim what does not exist.** Documentation and the README roadmap must
   match the code.

## Verification loop

Work is done only when deterministic checks pass, not when the code looks right.

1. Edit a file. The project hook (`.claude/hooks/lint-changed-file.sh`) lints it
   immediately and reports any failure back to the agent.
2. Fix every reported failure before moving on.
3. Before committing, run the full suite:

   ```bash
   pre-commit run --all-files
   ```

4. For infrastructure changes, run `terraform validate` / `tofu validate` and a plan,
   and summarise the plan (adds, changes, destroys) in the pull request.

## Conventions by area

### Terraform / OpenTofu

- Modules must work with both Terraform and OpenTofu ([ADR-0003](docs/adr/0003-support-terraform-and-opentofu.md)).
- Pin `required_version` and every provider with a pessimistic constraint (`~>`).
- Every module has `main.tf`, `variables.tf`, `outputs.tf`, `versions.tf`, a README and tests.
- Every variable has a `type`, a `description` and `validation` where input is constrained.
- Encrypt data at rest and in transit; nothing is public by default.
- No wildcard IAM actions or resources; least privilege, scoped to named resources.
- Tag or label every resource with `project`, `environment` and `managed-by`.

### TypeScript projects

- Use **Bun** for everything: `bun install`, `bun add`, `bun run <script>`, `bunx <tool>`.
  Never use npm, npx, yarn or pnpm, and never commit their lockfiles; commit `bun.lock`.

### Frontend (Next.js)

- Build all UI from [shadcn/ui](https://ui.shadcn.com) components in `src/components/ui/`.
  Add missing ones with `bunx shadcn@latest add <component>`; do not hand-roll buttons,
  inputs, dialogs, cards or other primitives, and do not add another component library.
- Style layout with Tailwind utility classes and the theme tokens in `globals.css`
  (for example `text-muted-foreground`); no CSS modules and no hard-coded colours.
- Treat generated files in `src/components/ui/` as vendored: update them through the
  shadcn CLI rather than editing them by hand.
- Fetch and mutate server data with TanStack Query (query key factories, `infiniteQueryOptions`,
  optimistic updates with rollback); never `useEffect` + `fetch`.
- Access the database only through Drizzle in server-only modules (`import "server-only"`).
  Change the schema in `src/db/schema.ts` and generate a migration with `bun run db:generate`;
  never edit applied migrations.

### Containers and Kubernetes

- Multi-stage builds, minimal or distroless base images, non-root user, pinned base image digests.
- Every workload sets resource requests and limits, liveness and readiness probes, and a
  `securityContext` (`runAsNonRoot`, `readOnlyRootFilesystem`, `allowPrivilegeEscalation: false`,
  all capabilities dropped).
- Reference images by digest in deployed manifests.
- Clusters are changed through Git (Argo CD), never with `kubectl apply` against a live cluster.

### GitHub Actions

- Pin every third-party action to a full commit SHA, with the version in a comment.
- Set `permissions:` explicitly at workflow or job level, starting from `contents: read`.
- Authenticate to clouds with OIDC federation; never store long-lived cloud keys.
- Never check out or execute untrusted pull request code in `pull_request_target` workflows.

## Commands

| Task | Command |
|------|---------|
| Install hooks | `pre-commit install --install-hooks` |
| Run all checks | `pre-commit run --all-files` |
| Format Terraform | `terraform fmt -recursive` |
| Validate a module | `terraform -chdir=<module> init -backend=false && terraform -chdir=<module> validate` |

Linters that are not installed locally are skipped by the edit hook and enforced in CI.
