#!/usr/bin/env python3
"""Offline tests for the "Work out the station" step of factory-board.yml.

Runs the REAL bash from the workflow file, with a fake `gh` that returns
fixture JSON, and checks which arguments it would pass to board.sh.
No GitHub, no Claude, no board: each scenario takes milliseconds.

Usage: python3 test_board_station.py [path/to/repo]
"""
import json
import os
import subprocess
import sys
import tempfile
import textwrap

import yaml

REPO = sys.argv[1] if len(sys.argv) > 1 else "."
WORKFLOW = os.path.join(REPO, ".github/workflows/factory-board.yml")
BOT = "yasir-task-factory"

FAKE_GH = textwrap.dedent("""\
    #!/usr/bin/env bash
    # Fake gh: returns fixture JSON for the calls the station step makes,
    # and applies --jq like the real gh does.
    JQ=""
    ARGS=("$@")
    for ((i = 0; i < ${#ARGS[@]}; i++)); do
      if [ "${ARGS[i]}" = "--jq" ] || [ "${ARGS[i]}" = "-q" ]; then JQ="${ARGS[i+1]}"; fi
    done
    case "$1 $2" in
      "issue view") FILE=issue.json ;;
      "pr list")    FILE=prs.json ;;
      "pr view")    FILE=pr_view.json ;;
      api*)
        case "$*" in
          */events*|*/timeline*) FILE=events.json ;;
          *) echo "fake gh: unexpected api call: $*" >&2; exit 1 ;;
        esac ;;
      *) echo "fake gh: unexpected call: $*" >&2; exit 1 ;;
    esac
    if [ -n "$JQ" ]; then jq -r "$JQ" "$FIXTURES/$FILE"; else cat "$FIXTURES/$FILE"; fi
""")

T0 = "2026-12-20T10:00:00Z"   # first attempt
T1 = "2026-12-21T10:00:00Z"   # issue reopened
T2 = "2026-12-21T12:00:00Z"   # second attempt


def comment(heading, body_extra="", at=T0, by_bot=True):
    body = f"### {heading}\n\n{body_extra}" if heading else body_extra
    login = f"{BOT}[bot]" if by_bot else "yasirpucit"
    return {"author": {"login": login}, "body": body, "createdAt": at}


def pr(number, state, labels, created=T0, closed=None):
    """A factory PR. closed = when it was closed or merged (defaults to an hour after created)."""
    if closed is None and state != "OPEN":
        closed = created.replace("T10:", "T11:").replace("T12:", "T13:")
    return {"number": number, "state": state, "createdAt": created,
            "closedAt": closed, "mergedAt": closed if state == "MERGED" else None,
            "labels": [{"name": l} for l in labels]}


def scenario(name, expect, *, state="OPEN", reason="", labels=("factory",),
             comments=(), prs=(), pr_comments=(), event="issues", action="labeled",
             reopened_at=None):
    events = [{"event": "reopened", "created_at": reopened_at}] if reopened_at else []
    return dict(name=name, expect=expect, state=state, reason=reason,
                labels=list(labels), comments=list(comments), prs=list(prs),
                pr_comments=list(pr_comments), event=event, action=action, events=events)


APPROVE = "Factory review, round 1: `approve` (risk: `low`) -> `human`"
ESCALATE = "Factory review, round 2: `escalate` (risk: `high`) -> `human`"
BLOCKED = "Factory builder is blocked"
INTAKE_Q = "Factory intake: `needs_human` (risk: `medium`)"
INTAKE_OK = "Factory intake: `ready` (risk: `low`)"
INTAKE_NO = "Factory intake: `rejected` (risk: `low`)"
REVIEW_MARK = "<!-- factory-review -->"

# expect: dict of what must be in the args. Keys:
#   status   -> exact --status value, or None for "Status not changed"
#   waiting  -> exact --waiting value, "clear" for --clear-waiting, or absent = don't care
#   outcome  -> exact --outcome value, "clear" for --clear-outcome
#   last     -> substring expected in --last
#   reopened -> True if --reopened must be passed
#   risk     -> exact --risk value
SCENARIOS = [
    # ---- Intake -------------------------------------------------------
    scenario("01 new ticket, intake running",
             {"status": "Intake", "waiting": "clear"}),
    scenario("02 intake asks a question",
             {"status": "Intake", "waiting": "❓ Answer question"},
             labels=["factory", "factory:needs-human"],
             comments=[comment(INTAKE_Q, "#### Questions for a human\n- Which page?\n")]),
    scenario("03 intake rejects the ticket",
             {"status": "Closed", "outcome": "🚫 Rejected", "waiting": "clear"},
             labels=["factory", "factory:rejected"], comments=[comment(INTAKE_NO)]),
    # ---- Building -----------------------------------------------------
    scenario("04 intake ready, build queued",
             {"status": "Building", "waiting": "clear", "risk": "low"},
             labels=["factory", "factory:ready", "risk:low"], comments=[comment(INTAKE_OK)]),
    scenario("05 builder running",
             {"status": "Building", "waiting": "clear"},
             labels=["factory", "factory:building"]),
    scenario("06 builder blocked, no PR yet",
             {"status": "Building", "waiting": "🚧 Builder blocked"},
             labels=["factory", "factory:needs-human"], comments=[comment(BLOCKED)]),
    scenario("07 builder blocked during a fix round",
             {"status": "Building", "waiting": "🚧 Builder blocked"},
             labels=["factory", "factory:needs-human"], comments=[comment(BLOCKED)],
             prs=[pr(10, "OPEN", ["factory", "factory:needs-human"])]),
    # ---- Review -------------------------------------------------------
    scenario("08 PR open, review running (review workflow owns the column)",
             {"status": None},
             prs=[pr(10, "OPEN", ["factory", "factory:in-review"])], event="pull_request"),
    scenario("09 approved, suggest mode",
             {"status": "Ready to merge", "waiting": "clear"},
             prs=[pr(10, "OPEN", ["factory", "factory:needs-human"])],
             pr_comments=[comment(APPROVE, REVIEW_MARK)], event="pull_request"),
    scenario("10 approved, auto-merge label",
             {"status": "Ready to merge", "waiting": "clear"},
             prs=[pr(10, "OPEN", ["factory", "factory:approved"])], event="pull_request"),
    scenario("11 approver escalates",
             {"status": "Reviewing", "waiting": "🛡️ Escalated"},
             prs=[pr(10, "OPEN", ["factory", "factory:needs-human"])],
             pr_comments=[comment(ESCALATE, REVIEW_MARK)], event="pull_request"),
    scenario("12 approver requests changes",
             {"status": "Building", "waiting": "clear"},
             prs=[pr(10, "OPEN", ["factory", "factory:changes-requested"])], event="pull_request"),
    scenario("13 human /factory fix after an escalation (needs-human removed)",
             {"status": "Building", "waiting": "clear"},
             labels=["factory"],
             prs=[pr(10, "OPEN", ["factory", "factory:building"])],
             pr_comments=[comment(ESCALATE, REVIEW_MARK)], event="pull_request"),
    # ---- Failures -----------------------------------------------------
    scenario("14 workflow failed on the issue",
             {"status": None, "waiting": "⚠️ Run failed"},
             labels=["factory", "factory:error"],
             comments=[comment("Factory builder failed")]),
    scenario("15 workflow failed on the PR",
             {"status": None, "waiting": "⚠️ Run failed"},
             prs=[pr(10, "OPEN", ["factory", "factory:error"])], event="pull_request"),
    # ---- PR closed / issue closed ---------------------------------------
    scenario("16 PR closed without merging, issue still open",
             {"status": None, "waiting": "🚫 PR closed", "last": "PR #10 closed"},
             prs=[pr(10, "CLOSED", ["factory", "factory:needs-human"])],
             event="pull_request", action="closed"),
    scenario("17 PR merged (issue not closed yet)",
             {"status": "Closed", "outcome": "✅ Merged", "last": "Merged in PR #10"},
             prs=[pr(10, "MERGED", ["factory"])], event="pull_request", action="closed"),
    scenario("18 issue closed after merge",
             {"status": "Closed", "outcome": "✅ Merged"},
             state="CLOSED", reason="COMPLETED",
             prs=[pr(10, "MERGED", ["factory"])], action="closed"),
    scenario("19 issue closed as completed, nothing merged",
             {"status": "Closed", "outcome": "🗑️ Not planned", "last": "Closed without a merged PR"},
             state="CLOSED", reason="COMPLETED", action="closed"),
    scenario("20 issue closed as not planned while PR still open",
             {"status": "Closed", "outcome": "🗑️ Not planned"},
             state="CLOSED", reason="NOT_PLANNED",
             prs=[pr(10, "OPEN", ["factory", "factory:in-review"])], action="closed"),
    # ---- Reopen and retry -----------------------------------------------
    scenario("21 issue reopened",
             {"status": "Intake", "waiting": "clear", "outcome": "clear", "reopened": True,
              "last": "Reopened"},
             prs=[pr(10, "MERGED", ["factory"])], action="reopened", reopened_at=T1),
    scenario("22 reopened, factory re-added, old PR merged, intake running",
             {"status": "Intake", "waiting": "clear"},
             prs=[pr(10, "MERGED", ["factory"])], action="labeled", reopened_at=T1),
    scenario("23 reopened, factory re-added, old PR closed, intake running",
             {"status": "Intake", "waiting": "clear"},
             prs=[pr(10, "CLOSED", ["factory"])], action="labeled", reopened_at=T1),
    scenario("24 reopened, intake asks a question, old PR merged",
             {"status": "Intake", "waiting": "❓ Answer question"},
             labels=["factory", "factory:needs-human"],
             comments=[comment(INTAKE_Q, "#### Questions for a human\n- Which colour?\n")],
             prs=[pr(10, "MERGED", ["factory"])], reopened_at=T1),
    scenario("25 reopened, rebuilding, old PR merged",
             {"status": "Building", "waiting": "clear"},
             labels=["factory", "factory:building"],
             prs=[pr(10, "MERGED", ["factory"])], reopened_at=T1),
    scenario("26 reopened, new PR approved, old PR merged",
             {"status": "Ready to merge"},
             prs=[pr(10, "MERGED", ["factory"]), pr(12, "OPEN", ["factory", "factory:needs-human"], created=T2)],
             pr_comments=[comment(APPROVE, REVIEW_MARK, at=T2)], event="pull_request", reopened_at=T1),
    scenario("27 reopened, new attempt abandoned, issue closed as not planned",
             {"status": "Closed", "outcome": "🗑️ Not planned"},
             state="CLOSED", reason="NOT_PLANNED",
             prs=[pr(10, "MERGED", ["factory"]), pr(12, "CLOSED", ["factory"], created=T2)],
             action="closed", reopened_at=T1),
    scenario("28 new PR merged after a reopen",
             {"status": "Closed", "outcome": "✅ Merged", "last": "Merged in PR #12"},
             state="CLOSED", reason="COMPLETED",
             prs=[pr(10, "MERGED", ["factory"]), pr(12, "MERGED", ["factory"], created=T2)],
             action="closed", reopened_at=T1),
    # ---- Labels removed ---------------------------------------------------
    scenario("29 factory label removed (ticket taken out of the factory)",
             {"status": None},
             labels=[], action="unlabeled"),
]


def parse_args(out):
    """board-args is NUL-separated; turn it into a list."""
    return [a for a in out.split("\0") if a != ""]


def check(args, expect):
    problems = []

    def value(flag):
        return args[args.index(flag) + 1] if flag in args else None

    if "status" in expect:
        got = value("--status")
        if got != expect["status"]:
            problems.append(f"status: expected {expect['status']!r}, got {got!r}")
    for key, flag in (("waiting", "--waiting"), ("outcome", "--outcome")):
        if key not in expect:
            continue
        if expect[key] == "clear":
            if f"--clear-{key}" not in args:
                problems.append(f"{key}: expected --clear-{key}, got {value(flag)!r}")
        elif value(flag) != expect[key]:
            problems.append(f"{key}: expected {expect[key]!r}, got {value(flag)!r}")
    if "last" in expect and expect["last"] not in (value("--last") or ""):
        problems.append(f"last: expected to contain {expect['last']!r}, got {value('--last')!r}")
    if expect.get("reopened") and "--reopened" not in args:
        problems.append("expected --reopened")
    if "risk" in expect and value("--risk") != expect["risk"]:
        problems.append(f"risk: expected {expect['risk']!r}, got {value('--risk')!r}")
    return problems


def main():
    with open(WORKFLOW) as f:
        wf = yaml.safe_load(f)
    steps = wf["jobs"]["board"]["steps"]
    script = next(s["run"] for s in steps if s.get("name") == "Work out the station")

    failures = 0
    with tempfile.TemporaryDirectory() as tmp:
        bindir = os.path.join(tmp, "bin")
        os.makedirs(bindir)
        gh = os.path.join(bindir, "gh")
        with open(gh, "w") as f:
            f.write(FAKE_GH)
        os.chmod(gh, 0o755)
        step = os.path.join(tmp, "station.sh")
        with open(step, "w") as f:
            f.write(script)

        for sc in SCENARIOS:
            fx = os.path.join(tmp, "fx")
            os.makedirs(fx, exist_ok=True)
            json.dump({"state": sc["state"], "stateReason": sc["reason"] or None,
                       "labels": [{"name": l} for l in sc["labels"]],
                       "comments": sc["comments"]}, open(os.path.join(fx, "issue.json"), "w"))
            json.dump(sc["prs"], open(os.path.join(fx, "prs.json"), "w"))
            json.dump({"comments": sc["pr_comments"]}, open(os.path.join(fx, "pr_view.json"), "w"))
            json.dump(sc["events"], open(os.path.join(fx, "events.json"), "w"))
            runner_temp = os.path.join(tmp, "rt")
            os.makedirs(runner_temp, exist_ok=True)
            env = dict(os.environ, PATH=f"{bindir}:{os.environ['PATH']}", FIXTURES=fx,
                       RUNNER_TEMP=runner_temp, ISSUE="5", BOT=BOT, GH_REPO="owner/repo",
                       EVENT=sc["event"], ACTION=sc["action"])
            r = subprocess.run(["bash", step], env=env, capture_output=True, text=True)
            if r.returncode != 0:
                failures += 1
                print(f"FAIL  {sc['name']}\n      script error: {r.stderr.strip()[-300:]}")
                continue
            args = parse_args(open(os.path.join(runner_temp, "board-args")).read())
            problems = check(args, sc["expect"])
            if problems:
                failures += 1
                print(f"FAIL  {sc['name']}")
                for p in problems:
                    print(f"      {p}")
                print(f"      args: {' '.join(args)}")
            else:
                print(f"ok    {sc['name']}")

    print(f"\n{len(SCENARIOS) - failures}/{len(SCENARIOS)} passed")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
