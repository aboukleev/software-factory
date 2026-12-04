#!/usr/bin/env bash
set -euo pipefail

issue=$1
destination=$2
if [[ ! "$issue" =~ ^[0-9]+$ ]]; then
  echo "Expected a GitHub issue number" >&2
  exit 1
fi

ticket=$(gh issue view "$issue" --repo "$GH_REPO" --json number,title,body,labels,comments)
jq -r '
  "# " + .title + " (#" + (.number | tostring) + ")\n\n" + .body
  + ([.comments[]
      | select(.authorAssociation | IN("OWNER", "MEMBER", "COLLABORATOR"))
      | select(.body | contains("<!-- factory:status -->") | not)
      | "\n\n### " + .author.login + " (" + .createdAt + ")\n\n" + .body] | join(""))
' <<< "$ticket" > "$destination"

# Explicit pointers in the issue body identify the approved scope. Ordinary
# mentions of other issues are left as links.
references=$(jq -r '.body' <<< "$ticket" |
  sed -nE 's/^[[:space:]]*(Spec|Acceptance criteria):[[:space:]]*#([0-9]+)[[:space:]]*$/\2/p' |
  sort -u)
for reference in $references; do
  if [[ "$reference" == "$issue" ]]; then continue; fi
  gh issue view "$reference" --repo "$GH_REPO" --json title,body,url --jq \
    '"\n\n## Linked scope: " + .title + "\n\n" + .url + "\n\n" + .body' >> "$destination"
done

if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  printf 'auto_review=%s\n' "$(jq -r 'any(.labels[]; .name == "agent:auto-review")' <<< "$ticket")" >> "$GITHUB_OUTPUT"
fi
