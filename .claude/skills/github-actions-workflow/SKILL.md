---
name: github-actions-workflow
description: Create or change a GitHub Actions workflow under .github/workflows/. Use when adding CI, release, scanning or deployment workflows, or reusable workflows.
---

# GitHub Actions workflow

## 1. Structure

- Prefer reusable workflows (`workflow_call`) for steps shared between pipelines.
- Use path filters so a workflow only runs when relevant files change.
- Set `concurrency` to cancel superseded runs on the same branch.
- Set `timeout-minutes` on every job.
- Do not use `paths` filters on `pull_request` in workflows that feed a required check: a
  workflow that never starts leaves the check pending. Detect changes in a job instead,
  skip unaffected jobs, and add them to the `needs` of the always-running `CI passed` gate.

## 2. Security checklist

- [ ] `permissions:` set explicitly; default to `contents: read` and add only what each job needs
- [ ] Every third-party action pinned to a full commit SHA, with the version in a comment:
      `uses: actions/checkout@<40-char-sha> # v5.0.0`
- [ ] Cloud access through OIDC (`id-token: write`) and short-lived credentials only
- [ ] No secrets echoed to logs; untrusted input (issue titles, branch names) passed through
      environment variables, never interpolated directly into `run:` scripts
- [ ] No `pull_request_target` combined with checking out pull request code
- [ ] `persist-credentials: false` on `actions/checkout` unless the job pushes

## 3. Find the commit SHA for an action version

```bash
git ls-remote https://github.com/<owner>/<action> "refs/tags/<version>^{}" "refs/tags/<version>"
```

Use the peeled (`^{}`) SHA when present.

## 4. Verify

```bash
actionlint .github/workflows/<file>.yml
zizmor .github/workflows/<file>.yml
```

Fix every finding. Describe the triggers and required permissions in the pull request.
