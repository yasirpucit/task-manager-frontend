#!/usr/bin/env bash
# PreToolUse hook for Edit|Write. Exit 2 = block the edit and tell Claude why.
set -uo pipefail

INPUT=$(cat)
FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // empty')
FILE_PATH="${FILE_PATH//\\//}"

PROTECTED=(
  ".env"
  # ".github/"
  # ".claude/"
  # ".git/"
  # "CODEOWNERS"
  # ".pem"
  # ".key"
  "secrets"
)

for pattern in "${PROTECTED[@]}"; do
  if [[ "$FILE_PATH" == *"$pattern"* ]]; then
    echo "Blocked by factory guardrail: $FILE_PATH matches protected pattern '$pattern'. If this change is really needed, return status blocked and ask a human." >&2
    exit 2
  fi
done

exit 0
