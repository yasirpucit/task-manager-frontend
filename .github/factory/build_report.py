#!/usr/bin/env python3
"""Builds the per-ticket factory report from the records on factory-reports.

    build_report.py <reports-dir> (<issue-number> | --all) [--facts FILE]

<reports-dir> is a checkout of the factory-reports branch. For each issue it
writes issue-<N>-<YYYY-MM-DD>/REPORT.md from that folder's records (ordered by
"timestamp", not by file name), then rebuilds INDEX.md at the root.

--facts is a JSON file from gh: one object or a list of objects with
  number, title, state (OPEN/CLOSED), stateReason, url, merged_pr (or null).
An issue without facts is still reported, with an unknown title, and its
outcome is worked out from the records alone.

Times are shown in the FACTORY_TIMEZONE time zone (default UTC). Python
standard library only.
"""
import argparse
import datetime as dt
import glob
import json
import os
import re
import sys

try:
    from zoneinfo import ZoneInfo
except ImportError:  # Python < 3.9
    ZoneInfo = None

SUMMARY_MARK = "<!-- factory-report-summary"
COST_LABEL = "estimated API-equivalent cost (not billed on the Pro plan)"


def warn(message):
    print(f"::warning::build_report.py: {message}", file=sys.stderr)


# ---------------------------------------------------------------- time


def load_zone():
    name = os.environ.get("FACTORY_TIMEZONE", "").strip() or "UTC"
    if name == "UTC":
        return dt.timezone.utc, "UTC"
    try:
        return ZoneInfo(name), name
    except Exception:  # unknown name, or no time zone database
        warn(f"time zone '{name}' is not available here, using UTC")
        return dt.timezone.utc, "UTC"


ZONE, ZONE_NAME = load_zone()


def parse_time(value):
    if not isinstance(value, str):
        return None
    try:
        t = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return t if t.tzinfo else t.replace(tzinfo=dt.timezone.utc)


def local(t, with_zone=False):
    if t is None:
        return "–"
    text = t.astimezone(ZONE).strftime("%d %b %Y, %H:%M")
    return f"{text} ({ZONE_NAME})" if with_zone else text


def duration(seconds):
    if seconds is None:
        return "–"
    seconds = int(round(seconds))
    if seconds < 60:
        return f"{seconds} s"
    minutes, seconds = divmod(seconds, 60)
    if minutes < 60:
        return f"{minutes} min {seconds} s" if seconds else f"{minutes} min"
    hours, minutes = divmod(minutes, 60)
    if hours < 24:
        return f"{hours} h {minutes} min"
    days, hours = divmod(hours, 24)
    return f"{days} d {hours} h"


# ---------------------------------------------------------------- helpers


def get(obj, *path):
    """obj[path[0]][path[1]]..., or None if any step is missing."""
    for key in path:
        if not isinstance(obj, dict):
            return None
        obj = obj.get(key)
    return obj


def cell(value):
    """Text that is safe inside a Markdown table cell."""
    if value is None or value == "":
        return "–"
    return str(value).replace("|", "\\|").replace("\r", "").replace("\n", " ")


def money(value):
    return f"${value:.2f}" if isinstance(value, (int, float)) else "–"


def plural(n, word):
    return f"{n} {word}" if n == 1 else f"{n} {word}s"


def details(summary, body):
    body = (body or "").strip()
    if not body:
        return ""
    # Agent text has its own "## ..." headings: move them below the report's own.
    body = re.sub(r"(?m)^(#{1,4}) ", lambda m: "#" * (len(m.group(1)) + 2) + " ", body)
    return f"<details><summary>{summary}</summary>\n\n{body}\n\n</details>\n"


def round_text(value):
    return str(value) if value is not None else "–"


# ---------------------------------------------------------------- records


def read_records(folder):
    records = []
    for path in glob.glob(os.path.join(folder, "*.json")):
        try:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
        except (OSError, ValueError) as e:
            warn(f"skipped {path}: {e}")
            continue
        if not isinstance(data, dict):
            warn(f"skipped {path}: not a JSON object")
            continue
        data["_file"] = os.path.basename(path)
        data["_time"] = parse_time(data.get("timestamp"))
        records.append(data)
    # By timestamp; records without one go last, in file name order.
    far = dt.datetime.max.replace(tzinfo=dt.timezone.utc)
    records.sort(key=lambda r: (r["_time"] or far, r["_file"]))
    add_requesters(records)
    return records


def add_requesters(records):
    """Sets "_requested_by" on every fix build: "approver", "human" or None (unknown).

    Records from before "requested_by" existed get it from the action of the
    last review before the build: "fix" = approver, "human" or "merge" = human.
    """
    action = None
    for r in records:
        stage = stage_of(r)
        if stage == "review":
            action = r.get("action") or action  # a cancelled review has no action
        elif stage == "build" and r.get("mode") == "fix":
            inferred = {"fix": "approver", "human": "human", "merge": "human"}.get(action)
            r["_requested_by"] = r.get("requested_by") or inferred


def stage_of(record):
    stage = record.get("stage")
    if isinstance(stage, str) and stage:
        return stage
    return re.sub(r"(-\d+)?\.json$", "", record["_file"])


def agent_runs(record):
    """(label, agent) for every agent run in a record."""
    stage = stage_of(record)
    runs = []
    if stage in ("intake", "build") and isinstance(record.get("agent"), dict):
        label = stage if stage == "intake" else f"build ({record.get('mode') or '?'})"
        runs.append((label, record["agent"]))
    if stage == "review":
        for name, reviewer in (record.get("reviewers") or {}).items():
            if isinstance(get(reviewer, "agent"), dict):
                runs.append((f"reviewer: {name}", reviewer["agent"]))
        if isinstance(get(record, "approver", "agent"), dict):
            runs.append(("approver", record["approver"]["agent"]))
    return runs


def result_of(record):
    stage = stage_of(record)
    if stage == "intake":
        decision = record.get("decision") or "?"
        if decision == "needs_human":
            return f"needs_human: {plural(len(record.get('questions') or []), 'question')}"
        risk = record.get("risk")
        return f"{decision} (risk {risk})" if risk else decision
    if stage == "build":
        status = record.get("status") or "?"
        if status == "done":
            parts = [status]
            if record.get("files_changed") is not None:
                parts.append(plural(record["files_changed"], "file"))
            if record.get("lines_added") is not None or record.get("lines_removed") is not None:
                parts.append(f"+{record.get('lines_added') or 0}/-{record.get('lines_removed') or 0}")
            return ", ".join(parts)
        return status
    if stage == "gate":
        passed = record.get("passed")
        return "checks passed" if passed is True else "checks failed" if passed is False else "checks: ?"
    if stage == "review":
        decision = get(record, "approver", "output", "decision")
        action = record.get("action")
        if not decision:
            return "no approver result"
        return f"{decision} -> {action}" if action else decision
    if stage == "error":
        return "workflow failed"
    if stage == "build-refused":
        return "build refused"
    return "–"


def stage_label(record):
    stage = stage_of(record)
    if stage == "build" and record.get("mode"):
        return f"build ({record['mode']})"
    return stage


# ---------------------------------------------------------------- summary


def summarize(issue, folder, records, facts):
    """The facts INDEX.md needs, also saved in REPORT.md."""
    times = [r["_time"] for r in records if r["_time"]]
    intakes = [r for r in records if stage_of(r) == "intake"]
    reviews = [r for r in records if stage_of(r) == "review"]
    risk = None
    for r in reversed(reviews):
        risk = get(r, "approver", "output", "risk")
        if risk:
            break
    if not risk:
        risk = next((r.get("risk") for r in reversed(intakes) if r.get("risk")), None)

    merged_pr = facts.get("merged_pr") if facts else None
    state = (facts or {}).get("state")
    last_decision = intakes[-1].get("decision") if intakes else None
    if merged_pr:
        outcome = "Merged"
    elif state == "CLOSED":
        outcome = "Rejected" if last_decision == "rejected" else "Not planned"
    elif state == "OPEN":
        outcome = "Still open"
    else:
        outcome = "Unknown"

    pr = merged_pr or next((r.get("pr") for r in reversed(records) if r.get("pr")), None)
    cost = sum(a.get("total_cost_usd") or 0 for r in records for _, a in agent_runs(r)
               if isinstance(a.get("total_cost_usd"), (int, float)))
    return {
        "issue": issue,
        "folder": os.path.basename(folder),
        "title": (facts or {}).get("title"),
        "url": (facts or {}).get("url") or repo_url(records, f"issues/{issue}"),
        "pr": pr,
        "pr_url": repo_url(records, f"pull/{pr}") if pr else None,
        "outcome": outcome,
        "risk": risk,
        "rounds": len(round_sections(records)[0]),
        "started": times[0].isoformat() if times else None,
        "finished": times[-1].isoformat() if times else None,
        "cost": round(cost, 4),
        "has_report": False,
    }


def repo_url(records, path):
    for r in records:
        m = re.match(r"(https://[^/]+/[^/]+/[^/]+)/actions/", r.get("run_url") or "")
        if m:
            return f"{m.group(1)}/{path}"
    return None


def round_sections(records):
    """Review rounds in time order, each with the builds that led to it.

    A new section starts when a gate or review record has a different round
    from the current section. Builds go to the next section; builds after the
    last one are returned separately.
    """
    sections, pending = [], []
    for r in records:
        stage = stage_of(r)
        if stage == "build":
            pending.append(r)
        elif stage in ("gate", "review"):
            if not sections or sections[-1]["round"] != r.get("round"):
                sections.append({"round": r.get("round"), "builds": [], "gates": [], "reviews": []})
            section = sections[-1]
            section["builds"] += pending
            pending = []
            section["gates" if stage == "gate" else "reviews"].append(r)
    return sections, pending


# ---------------------------------------------------------------- report


def round_heading(section, first):
    """"Round N" and who asked for it."""
    heading = f"Round {round_text(section['round'])}"
    fixes = [b for b in section["builds"] if b.get("mode") == "fix"]
    if not fixes:
        # E.g. the PR was closed and reopened: reviewed again, nothing asked for.
        return heading if first or section["builds"] else f"{heading} (re-review, no changes asked for)"
    asked = fixes[-1]
    if asked["_requested_by"] == "approver":
        return f"{heading} (approver asked for changes)"
    if asked["_requested_by"] == "human":
        text = " ".join(str(asked.get("instructions") or "").split())
        if len(text) > 120:
            text = text[:119].rstrip() + "…"
        text = text.replace("<", "&lt;").replace(">", "&gt;")
        return f"{heading} (you asked: '{text}')" if text else f"{heading} (you asked for changes)"
    return heading


def build_section(build):
    lines = [f"**Build ({build.get('mode') or '?'}), {local(build['_time'])}:** {result_of(build)}"]
    if build.get("pr_title"):
        lines[0] += f" · {build['pr_title']}"
    if build.get("checks_passed") is not None:
        lines.append(f"Checks in the agent session: {'passed' if build['checks_passed'] else 'not passed'}.")
    if build.get("question"):
        lines.append(f"Question: {build['question']}")
    text = "  \n".join(lines) + "\n"
    return text + details("Build summary", build.get("summary"))


def upgrade_section(upgrade):
    """The risk upgrade of a review: who else ran, and what the first approver said."""
    if not isinstance(upgrade, dict):
        return ""
    added = ", ".join(upgrade.get("added_reviewers") or []) or "no further reviewers"
    first = get(upgrade, "first_approver", "output") or {}
    decision = f"**Decision:** `{first.get('decision') or 'no result'}`, risk {first.get('risk') or '?'}"
    return (f"\nRisk raised by the approver: {upgrade.get('from') or '?'} -> {upgrade.get('to') or '?'}; also ran: {added}\n\n"
            + details("First approver, before the risk was raised", f"{decision}\n\n{first.get('summary') or ''}"))


def review_section(review):
    out = []
    if review.get("routing"):
        out.append(f"Routing: {review['routing']}\n\n")
    reviewers = review.get("reviewers") or {}
    if reviewers:
        out.append("| Reviewer | Ran | Model | Outcome |\n|---|---|---|---|\n")
        for name, rv in reviewers.items():
            rv = rv if isinstance(rv, dict) else {}
            ran = "yes" if rv.get("ran") else "skipped" if rv.get("ran") is False else "?"
            model = rv.get("model") or get(rv, "agent", "model")
            out.append(f"| {cell(name)} | {ran} | {cell(model)} | {cell(rv.get('outcome'))} |\n")
        out.append("\n")
        for name, rv in reviewers.items():
            if isinstance(rv, dict) and rv.get("ran"):
                out.append(details(f"Findings: {name}", rv.get("findings")))
    out.append(upgrade_section(review.get("risk_upgrade")))
    approver = review.get("approver") or {}
    output = approver.get("output") if isinstance(approver, dict) else None
    if isinstance(output, dict):
        out.append(f"\n**Approver** ({cell(approver.get('model'))}): `{output.get('decision') or '?'}`, "
                   f"risk {output.get('risk') or '?'}, action `{review.get('action') or '?'}`"
                   + (", sensitive paths changed" if review.get("sensitive_paths") else "") + "\n\n")
        if output.get("summary"):
            out.append(f"{output['summary'].strip()}\n\n")
        blocking = output.get("blocking_findings") or []
        if blocking:
            out.append("Blocking findings:\n" + "".join(f"- {b}\n" for b in blocking) + "\n")
    else:
        out.append("\n**Approver:** no result (the run stopped before the approver finished).\n\n")
    return "".join(out)


def write_report(folder, records, summary):
    issue = summary["issue"]
    out = []
    title = summary["title"] or "(title unknown)"
    out.append(f"# #{issue}: {title}\n\n")
    links = []
    if summary["url"]:
        links.append(f"[Issue #{issue}]({summary['url']})")
    if summary["pr"]:
        links.append(f"[PR #{summary['pr']}]({summary['pr_url']})" if summary["pr_url"] else f"PR #{summary['pr']}")
    if links:
        out.append(" · ".join(links) + "\n\n")
    started, finished = parse_time(summary["started"]), parse_time(summary["finished"])
    total = (finished - started).total_seconds() if started and finished else None
    out.append("| | |\n|---|---|\n")
    for label, value in (("Outcome", summary["outcome"]), ("Risk", summary["risk"]),
                         ("Review rounds", summary["rounds"]),
                         ("Started", local(started, True)), ("Finished", local(finished, True)),
                         ("Total time", duration(total)),
                         ("Cost", f"{money(summary['cost'])}, {COST_LABEL}")):
        out.append(f"| {label} | {cell(value)} |\n")

    # Timeline
    out.append(f"\n## Timeline ({ZONE_NAME})\n\n| Time | Stage | Round | Result | Run |\n|---|---|---|---|---|\n")
    for r in records:
        run = f"[run]({r['run_url']})" if r.get("run_url") else "–"
        out.append(f"| {local(r['_time'])} | {cell(stage_label(r))} | {round_text(r.get('round'))} "
                   f"| {cell(result_of(r))} | {run} |\n")

    # Intake
    intakes = [r for r in records if stage_of(r) == "intake"]
    if intakes:
        out.append("\n## Intake\n\n| Time | Decision | Risk | Questions | Rescoped |\n|---|---|---|---|---|\n")
        for r in intakes:
            out.append(f"| {local(r['_time'])} | {cell(r.get('decision'))} | {cell(r.get('risk'))} "
                       f"| {len(r.get('questions') or [])} | {'yes' if r.get('rescoped') else 'no'} |\n")
        asked = [(r, q) for r in intakes for q in (r.get("questions") or [])]
        if asked:
            out.append("\n**Questions asked:**\n\n")
            for r, q in asked:
                out.append(f"- {local(r['_time'])}: {str(q).strip()}\n")
        last = intakes[-1]
        if last.get("reason"):
            out.append(f"\n**Reason ({last.get('decision') or '?'}):** {last['reason'].strip()}\n")
        follow_ups = [f for r in intakes for f in (r.get("follow_ups") or [])]
        if follow_ups:
            out.append("\n**Follow-ups suggested:**\n\n")
            for f in follow_ups:
                out.append(f"- {f.get('title') if isinstance(f, dict) and f.get('title') else json.dumps(f, ensure_ascii=False) if not isinstance(f, str) else f}\n")
        spec_from = next((r for r in reversed(intakes) if r.get("decision") == "ready" and r.get("spec")), None)
        spec_from = spec_from or next((r for r in reversed(intakes) if r.get("spec")), None)
        if spec_from:
            out.append("\n" + details(f"Final spec ({local(spec_from['_time'])})", spec_from["spec"]))

    # Rounds
    sections, later_builds = round_sections(records)
    for i, section in enumerate(sections):
        out.append(f"\n## {round_heading(section, i == 0)}\n\n")
        for b in section["builds"]:
            out.append(build_section(b) + "\n")
        for g in section["gates"]:
            out.append(f"**Checks, {local(g['_time'])}:** {result_of(g)}\n\n")
        for i, rv in enumerate(section["reviews"]):
            heading = "### Review" if len(section["reviews"]) == 1 else f"### Review, attempt {i + 1}"
            out.append(f"{heading} ({local(rv['_time'])})\n\n{review_section(rv)}")
    if later_builds:
        out.append("\n## Builds after the last review\n\n")
        for b in later_builds:
            out.append(build_section(b) + "\n")

    other = [r for r in records if stage_of(r) not in ("intake", "build", "gate", "review")]
    if other:
        out.append("\n## Other records\n\n")
        for r in other:
            run = f" ([run]({r['run_url']}))" if r.get("run_url") else ""
            out.append(f"- {local(r['_time'])}: {stage_label(r)}, {result_of(r)}{run}\n")

    # Usage
    runs = [(r, label, a) for r in records for label, a in agent_runs(r)]
    out.append("\n## Agent usage\n\n")
    if runs:
        out.append(f"Cost is the {COST_LABEL}.\n\n"
                   "| Time | Run | Model | Turns | Duration | Cost |\n|---|---|---|---|---|---|\n")
        turns = secs = cost = 0
        for r, label, a in runs:
            n, ms, usd = a.get("num_turns"), a.get("duration_ms"), a.get("total_cost_usd")
            turns += n if isinstance(n, int) else 0
            secs += ms / 1000 if isinstance(ms, (int, float)) else 0
            cost += usd if isinstance(usd, (int, float)) else 0
            out.append(f"| {local(r['_time'])} | {cell(label)} | {cell(a.get('model'))} | {cell(n)} "
                       f"| {duration(ms / 1000) if isinstance(ms, (int, float)) else '–'} | {money(usd)} |\n")
        out.append(f"| **Total** | {plural(len(runs), 'run')} | | {turns} | {duration(secs)} | **{money(cost)}** |\n")
    else:
        out.append("No agent runs recorded.\n")

    out.append(f"\n{SUMMARY_MARK} {json.dumps(dict(summary, has_report=True), ensure_ascii=False)} -->\n")
    with open(os.path.join(folder, "REPORT.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write("".join(out))


# ---------------------------------------------------------------- index


def saved_summary(folder):
    try:
        with open(os.path.join(folder, "REPORT.md"), encoding="utf-8") as f:
            text = f.read()
    except OSError:
        return None
    start = text.rfind(SUMMARY_MARK)
    if start < 0:
        return None
    body = text[start + len(SUMMARY_MARK):].split("-->", 1)[0]
    try:
        return json.loads(body)
    except ValueError:
        return None


def report_link(summary):
    if not summary.get("has_report"):
        return "–"
    return f"[REPORT.md]({summary['folder']}/REPORT.md)"


def write_index(root, summaries):
    rows = sorted(summaries, key=lambda s: (s.get("started") or "", s.get("issue") or 0), reverse=True)
    out = ["# Factory tickets\n\n",
           f"Newest first. Times in {ZONE_NAME}. Cost is the {COST_LABEL}.\n\n",
           "| Issue | Title | Outcome | Risk | Rounds | Started | Finished | Est. cost | Report |\n",
           "|---|---|---|---|---|---|---|---|---|\n"]
    for s in rows:
        issue = f"[#{s['issue']}]({s['url']})" if s.get("url") else f"#{s.get('issue')}"
        out.append(f"| {issue} | {cell(s.get('title'))} | {cell(s.get('outcome'))} | {cell(s.get('risk'))} "
                   f"| {cell(s.get('rounds'))} | {local(parse_time(s.get('started')))} "
                   f"| {local(parse_time(s.get('finished')))} | {money(s.get('cost'))} "
                   f"| {report_link(s)} |\n")
    with open(os.path.join(root, "INDEX.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write("".join(out))


# ---------------------------------------------------------------- main


def load_facts(path):
    if not path:
        return {}
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    items = data if isinstance(data, list) else [data]
    facts = {}
    for item in items:
        if isinstance(item, dict) and str(item.get("number", "")).isdigit():
            facts[int(item["number"])] = item
    return facts


def issue_folders(root):
    folders = {}
    for path in glob.glob(os.path.join(root, "issue-*")):
        m = re.fullmatch(r"issue-(\d+)(-\d{4}-\d{2}-\d{2})?", os.path.basename(path))
        if m and os.path.isdir(path):
            folders.setdefault(int(m.group(1)), []).append(path)
    return folders


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("reports_dir")
    parser.add_argument("issue", help="an issue number, or --all")
    parser.add_argument("--facts", help="JSON file with the issue facts from gh")
    argv = ["ALL" if a == "--all" else a for a in sys.argv[1:]]
    args = parser.parse_args(argv)

    root = args.reports_dir
    folders = issue_folders(root)
    facts = load_facts(args.facts)
    if args.issue.upper() == "ALL":
        wanted = sorted(folders)
    elif args.issue.isdigit():
        wanted = [int(args.issue)]
        if wanted[0] not in folders:
            warn(f"no records for #{wanted[0]} in {root}")
    else:
        parser.error("issue must be a number or --all")

    for issue in wanted:
        for folder in folders.get(issue, []):
            records = read_records(folder)
            if not records:
                warn(f"no records in {folder}, skipped")
                continue
            summary = summarize(issue, folder, records, facts.get(issue))
            write_report(folder, records, summary)
            print(f"wrote {os.path.join(folder, 'REPORT.md')}")

    # INDEX.md: one row per folder, from the summary saved in its REPORT.md,
    # or from its records (and any facts) if it has no report yet.
    summaries = []
    for issue, paths in folders.items():
        for folder in paths:
            s = saved_summary(folder)
            if not s:
                records = read_records(folder)
                s = summarize(issue, folder, records, facts.get(issue)) if records else None
            if s:
                summaries.append(s)
    write_index(root, summaries)
    print(f"wrote {os.path.join(root, 'INDEX.md')} ({plural(len(summaries), 'ticket')})")


if __name__ == "__main__":
    main()
