#!/usr/bin/env bash
# PreToolUse hook for Bash. Exit 2 = block the command and tell Claude why.
# This is a deterministic guardrail: it runs no matter what the model decides.
set -uo pipefail

INPUT=$(cat)
CMD=$(echo "$INPUT" | jq -r '.tool_input.command // empty')

block() {
  echo "Blocked by factory guardrail: $1" >&2
  exit 2
}

# Agents never publish or merge; the workflow does that deterministically.
[[ "$CMD" =~ git[[:space:]]+push ]]            && block "git push is done by the workflow, not the agent."
[[ "$CMD" =~ git[[:space:]]+commit ]]          && block "git commit is done by the workflow, not the agent."
[[ "$CMD" =~ git[[:space:]]+reset[[:space:]]+--hard ]] && block "git reset --hard is not allowed."
[[ "$CMD" =~ gh[[:space:]]+pr[[:space:]]+merge ]] && block "Merging is decided by the approver gate."
[[ "$CMD" =~ --force ]]                         && block "--force flags are not allowed."

# Destructive or exfiltration-prone commands.
[[ "$CMD" =~ rm[[:space:]]+-[a-zA-Z]*r[a-zA-Z]*f ]] && block "rm -rf is not allowed."
[[ "$CMD" =~ (^|[[:space:];|&])(curl|wget|nc|ssh|scp)[[:space:]] ]] && block "Network tools are not allowed inside agent sessions."
[[ "$CMD" =~ \.env ]]                            && block "Reading or writing .env files is not allowed."
[[ "$CMD" =~ (printenv|^env$|[[:space:]]env[[:space:]]*$) ]] && block "Dumping environment variables is not allowed."

exit 0
