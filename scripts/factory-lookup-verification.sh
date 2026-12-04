#!/usr/bin/env bash
set -euo pipefail

head=$(git rev-parse HEAD)
if [[ "$head" != "$HEAD_SHA" || -n "$(git status --porcelain)" ]]; then
  exit 0
fi
receipt="factory-verified-$head-$1"
# A receipt is uploaded only after the implement workflow passes its gate.
# The run can still be in progress when it adds the auto-review label.
run_ids=$(gh api --method GET "repos/$GH_REPO/actions/artifacts" -f name="$receipt" \
  --jq '.artifacts[] | select(.expired == false) | .workflow_run.id' ) || exit 0
for run_id in $run_ids; do
  workflow=$(gh api "repos/$GH_REPO/actions/runs/$run_id" --jq .path) || continue
  if [[ "$workflow" == ".github/workflows/agent-implement.yml" ]]; then
    echo "Reusing implementation verification from run $run_id for $head against $1."
    printf 'Reused [implementation verification](%s/actions/runs/%s) for `%s` against `%s`.\n' \
      "$GITHUB_SERVER_URL/$GH_REPO" "$run_id" "$head" "$1" >> "$GITHUB_STEP_SUMMARY"
    echo 'verified=true' >> "$GITHUB_OUTPUT"
    exit 0
  fi
done
