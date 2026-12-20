#!/usr/bin/env bash
# Saves one record of a factory step to the factory-reports branch.
#   record.sh <issue-number> <stage-name> <json-file>
# Records go in issue-<N>-<YYYY-MM-DD>/ (the date the issue was created, UTC),
# or issue-<N>/ if that date can't be read. The first record of a stage is
# <stage>.json, later ones <stage>-2.json, <stage>-3.json, ... An existing file
# is never updated or overwritten.
# Needs GH_TOKEN. It never fails the calling job: problems are printed as warnings.

warn() { echo "::warning::record.sh: $*"; }

BRANCH=factory-reports
MAX_ATTEMPTS=5

# Sets FOLDER for the issue.
pick_folder() {
  local issue=$1 created
  created=$(gh api "repos/$GITHUB_REPOSITORY/issues/$issue" --jq .created_at 2>/dev/null)
  if [[ "$created" =~ ^([0-9]{4}-[0-9]{2}-[0-9]{2})T ]]; then
    FOLDER="issue-$issue-${BASH_REMATCH[1]}"
  else
    warn "could not read the creation date of #$issue, saving under issue-$issue"
    FOLDER="issue-$issue"
  fi
}

# <stage>.json for the first, <stage>-<n>.json after that.
file_name() {
  if [ "$2" -eq 1 ]; then echo "$1.json"; else echo "$1-$2.json"; fi
}

record() {
  local issue=${1:-} stage=${2:-} file=${3:-}
  [[ "$issue" =~ ^[0-9]+$ ]] || { warn "no issue number, nothing recorded"; return; }
  [ -n "$stage" ] && [ -s "$file" ] || { warn "missing stage name or JSON file"; return; }

  # The report orders records by "timestamp": add one if the caller left it out.
  local body="${RUNNER_TEMP:-/tmp}/record-body-$$.json"
  if ! jq --arg ts "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
      'if (.timestamp // "") == "" then . + {timestamp: $ts} else . end' "$file" > "$body"; then
    warn "the $stage record for #$issue is not valid JSON"
    rm -f "$body"
    return
  fi

  pick_folder "$issue"

  # Names already in the folder. A 404 means the folder doesn't exist yet.
  local taken="" listing
  if listing=$(gh api "repos/$GITHUB_REPOSITORY/contents/$FOLDER?ref=$BRANCH" --jq '.[].name' 2>&1); then
    taken=$listing
  elif [[ "$listing" != *"HTTP 404"* ]]; then
    warn "could not list $FOLDER, picking names by trial: $listing"
  fi

  local n=1 attempt path error
  for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
    while grep -qxF "$(file_name "$stage" "$n")" <<<"$taken"; do n=$((n + 1)); done
    path="$FOLDER/$(file_name "$stage" "$n")"
    # The body goes through stdin: a large record would not fit in an argument.
    # No "sha" is sent, so GitHub refuses to replace a file that already exists.
    if error=$(base64 < "$body" | tr -d '\n' \
      | jq -Rs --arg message "report: #$issue $stage" --arg branch "$BRANCH" \
          '{message: $message, branch: $branch, content: .}' \
      | gh api -X PUT "repos/$GITHUB_REPOSITORY/contents/$path" --input - 2>&1 >/dev/null); then
      echo "Recorded $path"
      rm -f "$body"
      return
    fi
    case "$error" in
      # Another run took this name at the same moment: try the next number.
      *"wasn't supplied"* | *"already exists"*) taken+=$'\n'"$(file_name "$stage" "$n")" ;;
      # Another run moved the branch: try the same name again.
      *"HTTP 409"*) sleep $((attempt * 2)) ;;
      *) break ;;
    esac
  done
  rm -f "$body"
  warn "could not save the $stage record for #$issue: $error"
}

record "$@"
exit 0
