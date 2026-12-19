#!/usr/bin/env bash
# Creates the labels the factory uses as its state machine. Run once per repo:
#   ./scripts/setup-labels.sh owner/repo
set -euo pipefail
REPO=${1:?usage: setup-labels.sh owner/repo}
mk() { gh label create "$1" --repo "$REPO" --color "$2" --description "$3" --force; }
mk "factory"                    "5319e7" "Owned by the AI software factory"
mk "factory:needs-human"        "d93f0b" "Factory is waiting for a human"
mk "factory:ready"              "0e8a16" "Spec agreed, ready to build"
mk "factory:building"           "fbca04" "Builder agent is working"
mk "factory:in-review"          "1d76db" "Reviewer agents are working"
mk "factory:changes-requested"  "e99695" "Approver sent it back to the builder"
mk "factory:approved"           "0e8a16" "Approved by the factory gate, auto-merge set"
mk "factory:rejected"           "b60205" "Intake rejected the ticket"
mk "factory:rescoped"           "5319e7" "Intake built a first slice; follow-ups suggested"
mk "factory:error"              "b60205" "Factory run failed, see the comment"
mk "risk:low"                   "c2e0c6" "Factory risk score"
mk "risk:medium"                "fef2c0" "Factory risk score"
mk "risk:high"                  "f9d0c4" "Factory risk score"
mk "surface:ui"                 "bfdadc" "Changes what users see or click"
mk "surface:security"           "d4c5f9" "Touches login, tokens, permissions or user data"
echo "Labels ready on $REPO"
