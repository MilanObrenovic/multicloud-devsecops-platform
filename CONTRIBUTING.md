# Contributing

Thanks for your interest in this project. This guide describes how changes are
proposed, reviewed and merged.

## Workflow

`main` is protected: no direct pushes, no force pushes, and changes land only
through pull requests.

1. Create a branch from the latest `main`.
2. Make small, focused commits (see [Commits](#commits)).
3. Open a pull request using the template and make sure all checks pass.
4. Pull requests are merged with a merge commit, so the commit history of the
   branch is preserved.

## Branch names

Use `<type>/<scope>-<short-description>` in kebab-case:

| Type | Purpose | Example |
|------|---------|---------|
| `feat` | New functionality or infrastructure | `feat/aws-eks-module` |
| `fix` | Bug fix | `fix/helm-notes-api-probe-timeout` |
| `ci` | CI/CD pipelines | `ci/github-actions-build-scan-sign` |
| `docs` | Documentation, ADRs | `docs/adr-0002-terraform-vs-opentofu` |
| `refactor` | Restructuring without behaviour change | `refactor/terraform-network-module-interface` |
| `test` | Tests only | `test/terratest-aws-network` |
| `chore` | Tooling and housekeeping | `chore/repo-governance` |

## Commits

Commits follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>(<optional scope>): <imperative summary, lower case, no period>

<optional body explaining why the change is needed>
```

Examples:

```text
feat(notes-api): add cursor pagination to GET /notes
fix(aws-eks): restrict cluster endpoint to private access
ci(github-actions): sign container images with cosign
```

Guidelines:

- One logical change per commit. Do not mix formatting with behaviour changes.
- Every commit should leave the repository in a working, lint-clean state.
- Use the body to explain *why*, not *what*.

## Local checks

This repository uses [pre-commit](https://pre-commit.com/) to run linters and
secret scanning before every commit:

```bash
pipx install pre-commit   # or: brew install pre-commit
pre-commit install --install-hooks
pre-commit install --hook-type commit-msg
pre-commit run --all-files
```

## Tests

Every change to application code under `apps/` includes new or updated tests, placed
next to the source file. The `require-tests` pre-commit hook rejects source files that
have no test; files tested another way are listed, with a reason, in
`.require-tests-ignore`. See [ADR-0008](docs/adr/0008-test-strategy-for-quill.md) for
which kind of test to write, and each app's README for the commands.

## Security

Never commit credentials, state files or real variable values. Report
vulnerabilities as described in [SECURITY.md](SECURITY.md).

## Code of conduct

By participating you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
