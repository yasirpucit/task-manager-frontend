#!/usr/bin/env bash
# Dry-run one factory station on your machine before wiring up CI.
#   ./scripts/run-stage-locally.sh intake 42     # runs the intake agent on issue #42
#   ./scripts/run-stage-locally.sh builder 42    # runs the builder on .factory/task.md
# Needs: claude (Claude Code CLI, logged in), gh (logged in), jq.
set -euo pipefail
STAGE=${1:?stage: intake|builder}
ISSUE=${2:?issue number}
mkdir -p .factory

gh issue view "$ISSUE" --json number,title,body,comments \
  --jq '"# #\(.number) \(.title)\n\n\(.body)\n\n## Comments\n\n" + ([.comments[] | "### @\(.author.login)\n\(.body)\n"] | join("\n"))' \
  > .factory/issue.md
cp .factory/issue.md .factory/task.md

case "$STAGE" in
  intake)
    claude -p "Read .factory/issue.md and return your intake decision as JSON with keys decision, risk, spec, questions, reason." \
      --agent intake --allowedTools "Read,Glob,Grep" --max-turns 25 --output-format json | jq -r '.result'
    ;;
  builder)
    claude -p "Read .factory/task.md, implement it with tests, run the checks in CLAUDE.md, then summarise what you changed." \
      --agent builder --max-turns 60 --output-format json | jq -r '.result'
    echo; echo "Review the changes with: git diff"
    ;;
esac
