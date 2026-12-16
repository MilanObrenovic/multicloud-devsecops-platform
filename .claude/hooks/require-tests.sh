#!/usr/bin/env bash
# Claude Code Stop hook: the agent may not finish while application code it
# changed has no matching test change.
#
# Collects every file changed since HEAD (including new, untracked files) and
# runs scripts/require-tests.sh --changed-together on them. On failure it exits
# with code 2, which sends the findings back to the agent instead of stopping.
# When the agent has already been sent back once (stop_hook_active), it is let
# through, so a change that truly needs no test cannot cause an endless loop;
# the agent must then explain why in its reply, and pre-commit and CI still apply.

set -uo pipefail

if ! command -v jq >/dev/null 2>&1; then
  echo "require-tests hook: jq is required but not installed; skipping" >&2
  exit 0
fi

[[ "$(jq -r '.stop_hook_active // false')" == "true" ]] && exit 0

cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

changed=()
while IFS= read -r file; do
  [[ -n "${file}" ]] && changed+=("${file}")
done < <({
  git diff --name-only --diff-filter=d HEAD
  git ls-files --others --exclude-standard
} | sort -u)

[[ ${#changed[@]} -eq 0 ]] && exit 0

if ! output="$(scripts/require-tests.sh --changed-together "${changed[@]}" 2>&1)"; then
  {
    echo "${output}"
    echo
    echo "Write or update those tests (see .claude/skills/testing/SKILL.md) and run them."
    echo "If a change really needs no test change, for example a comment-only edit,"
    echo "say so and why in your reply."
  } >&2
  exit 2
fi
