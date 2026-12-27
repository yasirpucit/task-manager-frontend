#!/usr/bin/env bash
# Mirrors a factory ticket's station to the "Software Factory" project board.
#   board.sh <issue-number> [--status S] [--round N | --clear-round] [--risk R]
#            [--waiting W | --clear-waiting] [--outcome O | --clear-outcome]
#            [--results TEXT] [--mark STATION=SYMBOL]... [--last TEXT] [--reopened]
#            [--only-from "A,B,C"] [--only-from-if-newer "D"]
# Adds the issue to the project if it isn't there, then sets only the fields given.
# Status columns: Intake, Building, Checking, Reviewing, Ready to merge, Closed.
# "Waiting on you" is set only when a human must act; "Outcome" only in Closed.
# --only-from applies the update only if the card's Status is one of those names
#   or empty, so a late step can't move a card backwards.
# --only-from-if-newer names more statuses the card may leave, but only if --round
#   is higher than the card's Round. Without both rounds the card stays.
# --mark keeps the Results marks for this job in $BOARD_MARKS (default
#   $RUNNER_TEMP/board-marks) and sets Results from them, for example
#   --mark Code=⏳ gives "Checks – · Code ⏳ · Security – · Tests – · Approver –".
#   Symbols: ✅ pass, ❌ fail, ⏳ running, – not run.
# A card in Closed is never changed, unless --reopened is given (the issue was
# reopened).
# Field and option names match ignoring case and surrounding spaces.
# Needs GH_TOKEN (the project token), FACTORY_PROJECT_OWNER,
# FACTORY_PROJECT_NUMBER and GITHUB_REPOSITORY.
# It never fails the caller: problems are printed as warnings, also added to the
# job's step summary, and it always exits 0.

export LC_ALL=C.UTF-8

warn() {
  echo "::warning::board.sh: $*"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    echo "- ⚠️ board.sh: $*" >> "$GITHUB_STEP_SUMMARY" || true
  fi
}

# Names are compared case-insensitively, ignoring leading and trailing spaces.
# Only A-Z are lowercased (like jq's ascii_downcase), so emoji are left intact.
norm() {
  local s=$1
  s=${s#"${s%%[![:space:]]*}"}
  s=${s%"${s##*[![:space:]]}"}
  printf '%s' "$s" | tr 'A-Z' 'a-z'
}
JQ_NORM='def norm: ascii_downcase | gsub("^\\s+|\\s+$"; "");'

STATIONS=(Checks Code Security Tests Approver)

# Applies the --mark values to the marks file and prints the Results text.
results_from_marks() {
  local file=${BOARD_MARKS:-${RUNNER_TEMP:-/tmp}/board-marks} station mark line
  declare -A marks=()
  for station in "${STATIONS[@]}"; do marks[$station]="–"; done
  if [ -f "$file" ]; then
    while read -r station mark; do
      [ -n "$station" ] && [ -n "${marks[$station]+set}" ] && [ -n "$mark" ] && marks[$station]=$mark
    done < "$file"
  fi
  for line in "$@"; do
    station=${line%%=*}
    mark=${line#*=}
    if [ -z "$station" ] || [ "$station" = "$line" ] || [ -z "${marks[$station]+set}" ]; then
      warn "unknown mark '$line', ignored"
      continue
    fi
    marks[$station]=$mark
  done
  : > "$file"
  local text=""
  for station in "${STATIONS[@]}"; do
    echo "$station ${marks[$station]}" >> "$file"
    text+="${text:+ · }$station ${marks[$station]}"
  done
  echo "$text"
}

main() {
  local issue=${1:-}
  shift || true
  [[ "$issue" =~ ^[0-9]+$ ]] || { warn "no issue number, board not updated"; return; }
  local owner=${FACTORY_PROJECT_OWNER:-} number=${FACTORY_PROJECT_NUMBER:-}
  if [ -z "$owner" ] || ! [[ "$number" =~ ^[0-9]+$ ]] || [ -z "${GH_TOKEN:-}" ]; then
    warn "project owner, number or token not set, board not updated"
    return
  fi

  # The edits, in order: field name, kind (select, number, text, clear) and value.
  local -a names=() kinds=() values=() marks=()
  local reopened=false only_from="" if_newer="" round="" value
  add() { names+=("$1"); kinds+=("$2"); values+=("$3"); }
  while [ $# -gt 0 ]; do
    value=${2:-}
    case "$1" in
      --status)        add "Status" select "$value"; shift ;;
      --round)         round=$value; add "Round" number "$value"; shift ;;
      --clear-round)   add "Round" clear "" ;;
      --risk)          add "Risk" select "$value"; shift ;;
      --waiting)       add "Waiting on you" select "$value"; shift ;;
      --clear-waiting) add "Waiting on you" clear "" ;;
      --outcome)       add "Outcome" select "$value"; shift ;;
      --clear-outcome) add "Outcome" clear "" ;;
      --results)       add "Results" text "$value"; shift ;;
      --mark)          marks+=("$value"); shift ;;
      --last)          value=${value//[$'\n\r\t']/ }; add "Last" text "${value:0:100}"; shift ;;
      --reopened)      reopened=true ;;
      --only-from)     only_from=$value; shift ;;
      --only-from-if-newer) if_newer=$value; shift ;;
      *)               warn "unknown option '$1', ignored" ;;
    esac
    shift
  done
  [ ${#marks[@]} -gt 0 ] && add "Results" text "$(results_from_marks "${marks[@]}")"
  [ ${#names[@]} -gt 0 ] || { warn "nothing to set for #$issue"; return; }

  local project_id item_id current="" card_round="" fields out
  if ! project_id=$(gh project view "$number" --owner "$owner" --format json --jq .id 2>&1); then
    warn "could not read project $owner/$number: $project_id"
    return
  fi
  if ! item_id=$(gh project item-add "$number" --owner "$owner" \
      --url "https://github.com/$GITHUB_REPOSITORY/issues/$issue" --format json --jq .id 2>&1); then
    warn "could not add #$issue to the project: $item_id"
    return
  fi

  # Closed is final, unless the issue was reopened.
  if out=$(gh api graphql -f id="$item_id" -f query='
    query($id: ID!) { node(id: $id) { ... on ProjectV2Item {
      status: fieldValueByName(name: "Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } }
      round: fieldValueByName(name: "Round") { ... on ProjectV2ItemFieldNumberValue { number } } } } }' \
    --jq '.data.node | (.status.name // ""), (.round.number // "")' 2>/dev/null); then
    { read -r current; read -r card_round; } <<<"$out"
  fi
  if [ "$(norm "$current")" = "closed" ] && [ "$reopened" != true ]; then
    echo "board: #$issue is $current, left as it is"
    return
  fi

  # --only-from-if-newer: such a card may be left only for a newer round.
  local allowed found=false
  if [ -n "$if_newer" ] && [ -n "$(norm "$current")" ]; then
    IFS=',' read -ra allowed <<<"$if_newer"
    for value in "${allowed[@]}"; do
      [ "$(norm "$value")" = "$(norm "$current")" ] || continue
      if ! [[ "$round" =~ ^[0-9]+$ && "$card_round" =~ ^[0-9]+$ ]] || [ "$round" -le "$card_round" ]; then
        echo "board: #$issue is in $current for round ${card_round:-unknown}, not changed by this step"
        return
      fi
      found=true
    done
  fi

  # --only-from: leave a card that has already moved past this step alone.
  if [ -n "$only_from" ] && [ "$found" != true ] && [ -n "$(norm "$current")" ]; then
    IFS=',' read -ra allowed <<<"$only_from"
    for value in "${allowed[@]}"; do
      if [ "$(norm "$value")" = "$(norm "$current")" ]; then found=true; break; fi
    done
    if [ "$found" != true ]; then
      echo "board: #$issue is in $current, not changed by this step"
      return
    fi
  fi

  if ! fields=$(gh project field-list "$number" --owner "$owner" --format json --limit 100 2>&1); then
    warn "could not read the project's fields: $fields"
    return
  fi

  local i name kind field_id option_id
  local -a args
  for i in "${!names[@]}"; do
    name=${names[$i]} kind=${kinds[$i]} value=${values[$i]}
    field_id=$(jq -r --arg n "$name" "$JQ_NORM"'
      first(.fields[] | select((.name | norm) == ($n | norm)) | .id) // ""' <<<"$fields")
    if [ -z "$field_id" ]; then
      warn "the project has no field '$name', skipped"
      continue
    fi
    case "$kind" in
      select)
        # Same name, or a name that ends with it ("Review PR" finds "👀 Review PR"),
        # ignoring case and surrounding spaces.
        option_id=$(jq -r --arg n "$name" --arg v "$value" "$JQ_NORM"'
          ($v | norm) as $want
          | first(.fields[] | select((.name | norm) == ($n | norm)) | (.options // [])[]
            | (.name | norm) as $have
            | select($want != "" and ($have == $want or ($have | endswith(" " + $want)))) | .id) // ""' <<<"$fields")
        if [ -z "$option_id" ]; then
          warn "'$name' has no option '$value', skipped"
          continue
        fi
        args=(--single-select-option-id "$option_id") ;;
      number)
        if ! [[ "$value" =~ ^[0-9]+$ ]]; then
          warn "'$name' needs a number, got '$value', skipped"
          continue
        fi
        args=(--number "$value") ;;
      text)
        if [ -n "$value" ]; then args=(--text "$value"); else args=(--clear); fi ;;
      clear)
        args=(--clear) ;;
    esac
    if ! out=$(gh project item-edit --id "$item_id" --project-id "$project_id" \
        --field-id "$field_id" "${args[@]}" 2>&1); then
      warn "could not set '$name' on #$issue: $out"
    fi
  done
  echo "board: #$issue updated (${names[*]})"
}

main "$@"
exit 0
