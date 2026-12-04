#!/usr/bin/env bash
set -euo pipefail

base=$(git rev-parse --verify "${1:?Pass the verification base commit}^{commit}")
head=$(git rev-parse HEAD)
git merge-base --is-ancestor "$base" "$head"
if [[ -n "${GITHUB_ACTIONS:-}" && -n "$(git status --porcelain)" ]]; then
  echo "Verification requires a clean commit." >&2
  git status --short
  exit 1
fi

summary=${GITHUB_STEP_SUMMARY:-/dev/null}
printf '### Factory verification\n\nCommit `%s` against `%s`\n\n' "$head" "$base" >> "$summary"
if ! git diff --quiet "$base" "$head" -- .oxlintrc.json; then
  echo "::notice file=.oxlintrc.json::Oxlint configuration changed. Review rule and exemption changes."
  printf 'Oxlint configuration changed in this diff.\n\n' >> "$summary"
fi
printf '| Check | Exit status | Seconds |\n| --- | --- | --- |\n' >> "$summary"

check() {
  local name=$1
  shift
  local start=$SECONDS status=0
  echo "Running $name at $head"
  "$@" || status=$?
  printf '| %s | %s | %s |\n' "$name" "$status" "$((SECONDS - start))" >> "$summary"
  printf '%s exited %s after %ss\n' "$name" "$status" "$((SECONDS - start))"
  return "$status"
}

check 'Repository checks' npm run check
if [[ -n "${FACTORY_TOOLS:-}" && ! -f playwright.config.ts ]]; then
  check 'Mutation tests' env MUTATION_DIFF_BASE="$base" node --import tsx "$FACTORY_TOOLS/scripts/mutate-diff.ts"
  check 'Production build' npm run build
  printf '| Browser smoke test | unavailable on this branch | — |\n' >> "$summary"
else
  check 'Mutation tests' env MUTATION_DIFF_BASE="$base" npm run test:mutation
  check 'Production build' npm run build
  check 'Browser smoke test' npm run test:browser
fi

if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  printf '%s\n%s\n' "$head" "$base" > "$RUNNER_TEMP/factory-verification.txt"
  printf 'receipt=factory-verified-%s-%s\n' "$head" "$base" >> "$GITHUB_OUTPUT"
fi
