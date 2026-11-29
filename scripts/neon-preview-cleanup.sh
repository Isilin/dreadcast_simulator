#!/usr/bin/env bash
# Deletes the Neon database branches that the Vercel integration creates for
# preview deployments (`preview/<git branch>`) once their Git branch is gone.
# The integration never deletes them, and a full project makes every new
# preview fail ("Resource provisioning failed").
#
#   neon-preview-cleanup.sh <git branch>  deletes preview/<git branch>
#   neon-preview-cleanup.sh --sweep       deletes every preview/* branch whose
#                                         Git branch no longer exists
#
# Environment: NEON_API_KEY, NEON_PROJECT_ID, and for --sweep GITHUB_REPOSITORY
# plus a token for `gh` (GH_TOKEN). DRY_RUN=1 only prints what would go.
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
# With an argument, only the branches whose name contains it.
preview_branches() {
  local cursor='' previous='' page
  while :; do
    local args=(--get "$api/branches" --data-urlencode 'limit=100')
    if [ -n "${1:-}" ]; then args+=(--data-urlencode "search=$1"); fi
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

if [ "${1:-}" = '--sweep' ]; then
  live=$(gh api --paginate "repos/${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is not set}/branches" --jq '.[].name')
  preview_branches | while IFS=$'\t' read -r id name; do
    if grep -qxF -- "${name#preview/}" <<<"$live"; then
      echo "kept $name"
    else
      delete_branch "$id" "$name"
    fi
  done
  exit 0
fi

target="preview/${1:?usage: neon-preview-cleanup.sh <git branch> | --sweep}"
match=$(preview_branches "$target" | awk -F '\t' -v name="$target" '$2 == name')
if [ -z "$match" ]; then
  echo "no Neon branch named $target"
  exit 0
fi
IFS=$'\t' read -r id name <<<"$match"
delete_branch "$id" "$name"
