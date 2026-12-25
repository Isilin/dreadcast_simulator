#!/usr/bin/env bash
# Deletes the Neon database branches that the Vercel integration creates for
# preview deployments (`preview/<git branch>`) once their Git branch is gone.
# The integration never deletes them, and a full project makes every new
# preview fail ("Resource provisioning failed").
#
#   neon-preview-cleanup.sh [<deleted git branch>]
#
# Deletes every preview/* branch whose Git branch no longer exists. The branch
# given counts as gone even if GitHub still lists it, as it may for a moment
# after the deletion.
#
# Environment: NEON_API_KEY, NEON_PROJECT_ID, GITHUB_REPOSITORY and a token for
# `gh` (GH_TOKEN). DRY_RUN=1 only prints what would go.
set -euo pipefail
# A failed API call inside $(...) must stop the script, not read as "no branch".
shopt -s inherit_errexit

api="https://console.neon.tech/api/v2/projects/${NEON_PROJECT_ID:?NEON_PROJECT_ID is not set}"

neon() {
  curl -fsS \
    -H "Authorization: Bearer ${NEON_API_KEY:?NEON_API_KEY is not set}" \
    -H 'Accept: application/json' \
    "$@"
}

# "<id>\t<name>" of the preview branches, never the default or a protected one.
preview_branches() {
  local cursor='' previous='' page
  while :; do
    local args=(--get "$api/branches" --data-urlencode 'limit=100')
    if [ -n "$cursor" ]; then args+=(--data-urlencode "cursor=$cursor"); fi
    page=$(neon "${args[@]}")
    jq -r '.branches[]
      | select((.name | startswith("preview/")) and (.default | not) and (.protected | not))
      | [.id, .name] | @tsv' <<<"$page"

    previous=$cursor
    cursor=$(jq -r '.pagination.next // empty' <<<"$page")
    if [ -z "$cursor" ] || [ "$cursor" = "$previous" ] ||
      [ "$(jq '.branches | length' <<<"$page")" -eq 0 ]; then
      break
    fi
  done
}

delete_branch() { # <id> <name>
  if [ "${DRY_RUN:-0}" = 1 ]; then
    echo "would delete $2"
    return
  fi
  neon -X DELETE "$api/branches/$1" >/dev/null
  echo "deleted $2"
}

deleted=${1:-}
# The previews first, the Git branches second: a branch pushed in between is
# then only missing from the previews, never taken for a deleted one.
previews=$(preview_branches)
if [ -z "$previews" ]; then
  echo "no preview branch"
  exit 0
fi

live=$(gh api --paginate "repos/${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is not set}/branches" --jq '.[].name')
# A repository always has a branch: an empty list is an error, and would
# otherwise delete every preview.
if [ -z "$live" ]; then
  echo "GitHub listed no branch: nothing deleted." >&2
  exit 1
fi

while IFS=$'\t' read -r id name; do
  branch=${name#preview/}
  if [ "$branch" != "$deleted" ] && grep -qxF -- "$branch" <<<"$live"; then
    echo "kept $name"
  else
    delete_branch "$id" "$name"
  fi
done <<<"$previews"
