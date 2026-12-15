# CLAUDE.md

@AGENTS.md

## Claude Code specifics

- **Hooks:** `.claude/settings.json` runs `.claude/hooks/lint-changed-file.sh` after every
  file edit. When it reports failures, fix them before continuing.
- **Permissions:** the shared settings deny applying or destroying infrastructure,
  changing live clusters, bypassing git hooks, force-pushing and reading secret files.
  Do not try to work around a denied command; explain what is needed instead.
- **Skills:** project skills in `.claude/skills/` hold the step-by-step checklists for
  recurring tasks. Use them when the task matches:
  - `terraform-module`: creating or changing a module under `infra/modules/`
  - `github-actions-workflow`: creating or changing a workflow under `.github/workflows/`
- **Personal settings** belong in `.claude/settings.local.json`, which is not committed.
