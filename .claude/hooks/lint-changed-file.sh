#!/usr/bin/env bash
# Claude Code PostToolUse hook: lint the file that was just written or edited.
#
# Reads the hook payload (JSON) from stdin, picks linters by file type and runs
# the ones that are installed. On failure it prints the findings to stderr and
# exits with code 2, which feeds them back to the agent so it can fix them.
# Linters that are not installed are skipped; CI enforces the full set.

set -uo pipefail

if ! command -v jq >/dev/null 2>&1; then
  echo "lint hook: jq is required but not installed; skipping" >&2
  exit 0
fi

file_path="$(jq -r '.tool_input.file_path // empty')"
[[ -z "${file_path}" || ! -f "${file_path}" ]] && exit 0

project_dir="${CLAUDE_PROJECT_DIR:-$(pwd)}"
rel_path="${file_path#"${project_dir}"/}"

failures=""

# run <tool> <args...>: run a linter if installed and collect its output on failure.
run() {
  local tool="$1"
  command -v "${tool}" >/dev/null 2>&1 || return 0
  local output
  if ! output="$("$@" 2>&1)"; then
    failures+=$'\n'"### ${tool} (${rel_path})"$'\n'"${output}"$'\n'
  fi
}

case "${rel_path}" in
  *.tf)
    if command -v terraform >/dev/null 2>&1; then
      run terraform fmt -check -diff "${file_path}"
    else
      run tofu fmt -check -diff "${file_path}"
    fi
    run tflint --chdir="$(dirname "${file_path}")"
    run checkov --quiet --compact --file "${file_path}"
    ;;
  .github/workflows/*.yml | .github/workflows/*.yaml)
    run actionlint "${file_path}"
    run zizmor --quiet "${file_path}"
    ;;
  */templates/*.yaml | */templates/*.yml)
    # Helm templates are not valid YAML until rendered; charts are linted in CI.
    ;;
  ansible/*.yml | ansible/*.yaml)
    run ansible-lint "${file_path}"
    ;;
  deploy/*.yaml | deploy/*.yml | platform/*.yaml | platform/*.yml)
    run kubeconform -strict -summary -ignore-missing-schemas "${file_path}"
    ;;
  *Dockerfile | *Dockerfile.* | *.dockerfile)
    run hadolint "${file_path}"
    ;;
  *.sh)
    run shellcheck "${file_path}"
    ;;
  *.json)
    run jq empty "${file_path}"
    ;;
esac

if [[ -n "${failures}" ]]; then
  {
    echo "Lint checks failed for ${rel_path}. Fix these findings before continuing:"
    echo "${failures}"
  } >&2
  exit 2
fi

exit 0
