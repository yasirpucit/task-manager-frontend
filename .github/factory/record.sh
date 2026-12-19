#!/usr/bin/env bash
# Saves one record of a factory step to the factory-reports branch.
#   record.sh <issue-number> <stage-name> <json-file>
# Needs GH_TOKEN. It never fails the calling job: problems are printed as warnings.

warn() { echo "::warning::record.sh: $*"; }

record() {
  local issue=${1:-} stage=${2:-} file=${3:-}
  [[ "$issue" =~ ^[0-9]+$ ]] || { warn "no issue number, nothing recorded"; return; }
  [ -n "$stage" ] && [ -s "$file" ] || { warn "missing stage name or JSON file"; return; }

  local attempt path error
  for attempt in 1 2 3 4; do
    # A new timestamp on every attempt, so an existing file is never updated.
    path="issue-$issue/$(date -u +%Y%m%d-%H%M%S)-$stage.json"
    # The body goes through stdin: a large record would not fit in an argument.
    if error=$(base64 < "$file" | tr -d '\n' \
      | jq -Rs --arg message "report: #$issue $stage" \
          '{message: $message, branch: "factory-reports", content: .}' \
      | gh api -X PUT "repos/$GITHUB_REPOSITORY/contents/$path" --input - 2>&1 >/dev/null); then
      echo "Recorded $path"
      return
    fi
    # Retry only when another run wrote to the branch or took the same name.
    case "$error" in
      *"HTTP 409"* | *"wasn't supplied"*) [ "$attempt" -lt 4 ] && sleep $((attempt * 2)) ;;
      *) break ;;
    esac
  done
  warn "could not save the $stage record for #$issue: $error"
}

record "$@"
exit 0
