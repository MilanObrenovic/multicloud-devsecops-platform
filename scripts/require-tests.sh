#!/usr/bin/env bash
# Checks that application source files have tests.
#
# Usage: scripts/require-tests.sh [--changed-together] FILE...
#
#   Default            every source file in FILE... must have a test file on disk.
#                      Used by pre-commit.
#   --changed-together the test file must also be in FILE... (it was created or
#                      changed in the same piece of work). Used by the agent
#                      Stop hook, so an agent cannot change code without tests.
#
# Which test satisfies a source file:
#   apps/*/src/**/name.ts(x)  ->  name.test.ts, name.test.tsx or name.int.test.ts
#                                 in the same folder
#   apps/*/**/name.go         ->  name_test.go in the same folder
#
# Files that are tested another way are listed, with a reason, in
# .require-tests-ignore at the repository root.

set -uo pipefail

repo_root="$(git rev-parse --show-toplevel)"
ignore_file="${repo_root}/.require-tests-ignore"

changed_together=false
if [[ "${1:-}" == "--changed-together" ]]; then
  changed_together=true
  shift
fi

files=("$@")

is_ignored() {
  local file="$1" pattern
  [[ -f "${ignore_file}" ]] || return 1
  while IFS= read -r pattern || [[ -n "${pattern}" ]]; do
    pattern="${pattern%%#*}"
    pattern="${pattern%"${pattern##*[![:space:]]}"}"
    [[ -z "${pattern}" ]] && continue
    # shellcheck disable=SC2053 # the pattern is a glob on purpose
    [[ "${file}" == ${pattern} ]] && return 0
  done <"${ignore_file}"
  return 1
}

# Prints the accepted test files for a source file, or nothing if it needs none.
candidate_tests() {
  local file="$1" base
  case "${file}" in
    *.d.ts | *.test.ts | *.test.tsx | *_test.go) return ;;
    apps/*/src/*.ts | apps/*/src/*.tsx)
      base="${file%.*}"
      printf '%s\n' "${base}.test.ts" "${base}.test.tsx" "${base}.int.test.ts"
      ;;
    apps/*.go)
      printf '%s\n' "${file%.go}_test.go"
      ;;
  esac
}

in_list() {
  local needle="$1" item
  for item in "${files[@]}"; do
    [[ "${item}" == "${needle}" ]] && return 0
  done
  return 1
}

missing=()
for file in "${files[@]}"; do
  [[ -f "${repo_root}/${file}" ]] || continue # deleted files need no test
  is_ignored "${file}" && continue

  candidates=()
  while IFS= read -r candidate; do
    [[ -n "${candidate}" ]] && candidates+=("${candidate}")
  done < <(candidate_tests "${file}")
  [[ ${#candidates[@]} -eq 0 ]] && continue

  satisfied=false
  for test_file in "${candidates[@]}"; do
    if ${changed_together}; then
      in_list "${test_file}" && satisfied=true
    else
      [[ -f "${repo_root}/${test_file}" ]] && satisfied=true
    fi
  done
  ${satisfied} || missing+=("${file} -> expected ${candidates[0]}")
done

if [[ ${#missing[@]} -gt 0 ]]; then
  if ${changed_together}; then
    echo "These source files changed without a matching test change:" >&2
  else
    echo "These source files have no test:" >&2
  fi
  printf '  %s\n' "${missing[@]}" >&2
  echo "Add or update the test, or list the file with a reason in .require-tests-ignore." >&2
  exit 1
fi
