#!/usr/bin/env python3
"""Builds the weekly factory metrics from the records on factory-reports.

    build_metrics.py <reports-dir> --facts FILE [--week-ending YYYY-MM-DD | --since-start]
                     [--repo-url URL] [--body FILE] [--title FILE]

<reports-dir> is a checkout of the factory-reports branch. It is read the same
way build_report.py reads it (this script imports that one, so a ticket's
outcome, risk, rounds and cost are the ones INDEX.md shows).

--facts is a JSON file from gh: a list of objects, one per issue, with
  number, title, state (OPEN/CLOSED), stateReason, url, closedAt,
  merged_pr (the merged PR's number, or null) and merged_at (its mergedAt).
A ticket without facts is still counted; its outcome is "Unknown".

The week runs Monday 00:00 to Sunday 23:59:59 in FACTORY_TIMEZONE (default
UTC). --week-ending is the Sunday that ends it; it defaults to the Sunday
before today (the week that just ended). Two groups of tickets are measured:
  this week        tickets whose first record is inside the week
  since the start  every ticket whose first record is before the week's end
Both show where the ticket stands now (merged, closed, open), not where it
stood at the end of the week.

--since-start measures every ticket up to now and skips the weekly parts.

Writes, when given, the Markdown body of the metrics issue (--body) and its
title (--title). Unless --since-start, it also puts this week's section into
<reports-dir>/METRICS.md (newest first; the section of the same week is
replaced). Python standard library only.
"""
import argparse
import datetime as dt
import json
import os
import re
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_report as br  # noqa: E402  (same folder)

ZONE, ZONE_NAME, COST_LABEL = br.ZONE, br.ZONE_NAME, br.COST_LABEL
METRICS_FILE = "METRICS.md"
FAR = dt.datetime.max.replace(tzinfo=dt.timezone.utc)


def warn(message):
    print(f"::warning::build_metrics.py: {message}", file=sys.stderr)


# ---------------------------------------------------------------- weeks


def default_week_ending():
    """The Sunday that ended the most recent complete week in FACTORY_TIMEZONE."""
    today = dt.datetime.now(ZONE).date()
    back = (today.weekday() + 1) % 7 or 7  # Monday -> 1 (yesterday), Sunday -> 7
    return today - dt.timedelta(days=back)


def midnight(day):
    return dt.datetime.combine(day, dt.time.min).replace(tzinfo=ZONE)


def range_label(monday, sunday):
    if monday.year != sunday.year:
        return f"{monday.day} {monday:%b %Y}–{sunday.day} {sunday:%b %Y}"
    if monday.month != sunday.month:
        return f"{monday.day} {monday:%b}–{sunday.day} {sunday:%b %Y}"
    return f"{monday.day}–{sunday.day} {sunday:%b %Y}"


# ---------------------------------------------------------------- tickets


def safe_text(text):
    """Issue titles are user text: no @mentions, no HTML, no broken tables."""
    text = br.cell(text)
    text = text.replace("<", "&lt;").replace(">", "&gt;").replace("[", "\\[").replace("]", "\\]")
    return text.replace("@", "@\u200b")


def analyse(issue, folders, records, fact):
    """Everything the metrics need about one ticket."""
    summary = br.summarize(issue, folders[0], records, fact)
    intakes = [r for r in records if br.stage_of(r) == "intake"]
    # The intake schema says "reject"; build_report.summarize only looks for "rejected".
    if summary["outcome"] == "Not planned" and intakes and intakes[-1].get("decision") in ("reject", "rejected"):
        summary["outcome"] = "Rejected"
    reviews = [r for r in records if br.stage_of(r) == "review"]
    builds = [r for r in records if br.stage_of(r) == "build"]
    decisions = [(r, br.get(r, "approver", "output", "decision")) for r in reviews]

    approval = next((r for r, d in decisions if d == "approve"), None)
    first_intake = intakes[0]["_time"] if intakes else None
    approved_at = approval["_time"] if approval else None
    merged_at = br.parse_time((fact or {}).get("merged_at")) if summary["outcome"] == "Merged" else None

    def span(a, b):
        if a and b and b >= a:
            return (b - a).total_seconds()
        if a and b:
            warn(f"#{issue}: times are out of order, left out of a median")
        return None

    cost_by_agent = {}
    for r in records:
        for label, agent in br.agent_runs(r):
            usd = agent.get("total_cost_usd")
            if isinstance(usd, (int, float)):
                key = "builder" if label.startswith("build") else label
                cost_by_agent[key] = cost_by_agent.get(key, 0) + usd

    times = [r["_time"] for r in records if r["_time"]]
    return {
        "issue": issue,
        "title": (fact or {}).get("title"),
        "url": summary["url"],
        "outcome": summary["outcome"],
        "risk": summary["risk"],
        "rounds": summary["rounds"],
        "started": min(times) if times else None,
        "questions": sum(len(r.get("questions") or []) for r in intakes),
        "reviewed": bool(reviews),
        "round1_approved": bool(decisions) and decisions[0][1] == "approve",
        "ai_fix_rounds": sum(1 for b in builds if b.get("_requested_by") == "approver"),
        "your_requests": sum(1 for b in builds if b.get("_requested_by") == "human"),
        "risk_upgrades": sum(1 for r in reviews if r.get("risk_upgrade")),
        "escalations": sum(1 for _, d in decisions if d == "escalate"),
        "change_requests": sum(1 for _, d in decisions if d == "changes"),
        "to_approval": span(first_intake, approved_at),
        "to_merge": span(approved_at, merged_at),
        "cost": sum(cost_by_agent.values()),
        "cost_by_agent": cost_by_agent,
    }


def load_tickets(root, facts):
    tickets = []
    for issue, folders in sorted(br.issue_folders(root).items()):
        records = []
        for folder in folders:
            records += br.read_records(folder)
        if not records:
            warn(f"no records for #{issue}, skipped")
            continue
        records.sort(key=lambda r: (r["_time"] or FAR, r["_file"]))
        tickets.append(analyse(issue, sorted(folders), records, facts.get(issue)))
    return tickets


# ---------------------------------------------------------------- numbers


def median(values):
    return statistics.median(values) if values else None


def exceptions(ticket):
    """Why a merged low-risk ticket did not pass first time. Your own requests don't count."""
    reasons = []
    if not ticket["reviewed"]:
        reasons.append("no review recorded")
    if ticket["ai_fix_rounds"]:
        reasons.append(br.plural(ticket["ai_fix_rounds"], "AI fix round"))
    if ticket["escalations"]:
        reasons.append(f"escalated by the approver {br.plural(ticket['escalations'], 'time')}")
    if ticket["change_requests"]:
        reasons.append(f"changes requested {br.plural(ticket['change_requests'], 'time')}")
    return reasons


def measure(tickets):
    count = lambda outcome: sum(1 for t in tickets if t["outcome"] == outcome)  # noqa: E731
    merged = [t for t in tickets if t["outcome"] == "Merged"]
    reviewed_merged = [t for t in merged if t["reviewed"]]
    in_review = [t for t in tickets if t["rounds"] >= 1]
    worst = max(in_review, key=lambda t: (t["ai_fix_rounds"], -t["issue"]), default=None)
    low = [t for t in merged if t["risk"] == "low"]
    clean = [t for t in low if not exceptions(t)]
    by_agent = {}
    for t in tickets:
        for agent, usd in t["cost_by_agent"].items():
            by_agent[agent] = by_agent.get(agent, 0) + usd
    total_cost = sum(t["cost"] for t in tickets)
    merged_cost = sum(t["cost"] for t in merged)
    return {
        "tickets": tickets,
        "started": len(tickets),
        "merged": len(merged),
        "not_planned": count("Not planned"),
        "rejected": count("Rejected"),
        "open": count("Still open"),
        "unknown": count("Unknown"),
        "round1": (sum(1 for t in reviewed_merged if t["round1_approved"]), len(reviewed_merged)),
        "avg_ai_rounds": (sum(t["ai_fix_rounds"] for t in in_review) / len(in_review)) if in_review else None,
        "reviewed": len(in_review),
        "worst_ai_rounds": worst if worst and worst["ai_fix_rounds"] else None,
        "your_requests": [t for t in tickets if t["your_requests"]],
        "risk_upgrades": [t for t in tickets if t["risk_upgrades"]],
        "questions": sum(t["questions"] for t in tickets),
        "with_questions": sum(1 for t in tickets if t["questions"]),
        "to_approval": [t["to_approval"] for t in tickets if t["to_approval"] is not None],
        "to_merge": [t["to_merge"] for t in merged if t["to_merge"] is not None],
        "cost_total": total_cost,
        "cost_merged_only": (merged_cost / len(merged)) if merged else None,
        "cost_all_in": (total_cost / len(merged)) if merged else None,
        "cost_by_agent": by_agent,
        "low_merged": len(low),
        "low_clean": len(clean),
        "low_you_asked": [t for t in clean if t["your_requests"]],
        "low_exceptions": [(t, exceptions(t)) for t in low if exceptions(t)],
        "low_not_merged": sum(1 for t in tickets if t["risk"] == "low" and t["outcome"] != "Merged"),
    }


# ---------------------------------------------------------------- Markdown


def ticket_link(ticket):
    label = f"#{ticket['issue']}"
    return f"[{label}]({ticket['url']})" if ticket["url"] else label


def request_count(ticket, key="your_requests"):
    n = ticket[key]
    return ticket_link(ticket) + (f" ×{n}" if n > 1 else "")


def table(headers, rows):
    out = ["| " + " | ".join(headers) + " |", "|" + "---|" * len(headers)]
    out += ["| " + " | ".join(str(c) for c in row) + " |" for row in rows]
    return "\n".join(out) + "\n"


def n_or_dash(n, shown=None):
    return (shown if shown is not None else str(n)) if n else "–"


def percent(pair):
    done, total = pair
    return f"{round(100 * done / total)}% ({done} of {total})" if total else "–"


def timing(values):
    return f"{br.duration(median(values))} (n={len(values)})" if values else "–"


def agent_order(names):
    fixed = ["intake", "builder"]
    reviewers = sorted(n for n in names if n.startswith("reviewer"))
    return [n for n in fixed if n in names] + reviewers + [n for n in names if n == "approver"]


def results_table(columns):
    """columns: [(heading, measure)]."""
    def row(label, fn):
        return [label] + [fn(m) for _, m in columns]

    def worst(m):
        t = m["worst_ai_rounds"]
        return f"{ticket_link(t)}, {br.plural(t['ai_fix_rounds'], 'round')}" if t else "–"

    def total_and_tickets(key):
        def show(m):
            total = sum(t[key] for t in m[key])
            return f"{total} ({', '.join(request_count(t, key) for t in m[key])})" if total else "0"
        return show

    rows = [
        row("Tickets started", lambda m: m["started"]),
        row("Merged", lambda m: m["merged"]),
        row("Not planned", lambda m: m["not_planned"]),
        row("Rejected", lambda m: m["rejected"]),
        row("Still open", lambda m: m["open"]),
    ]
    if any(m["unknown"] for _, m in columns):
        rows.append(row("Outcome unknown (no issue facts)", lambda m: m["unknown"]))
    rows += [
        row("Merged tickets approved in review round 1", lambda m: percent(m["round1"])),
        row("AI fix rounds, average (tickets that reached review)",
            lambda m: f"{m['avg_ai_rounds']:.2f} (n={m['reviewed']})" if m["avg_ai_rounds"] is not None else "–"),
        row("AI fix rounds, worst ticket", worst),
        row("Your change requests", total_and_tickets("your_requests")),
        row("Risk upgrades by the approver", total_and_tickets("risk_upgrades")),
        row("Intake questions per ticket",
            lambda m: f"{m['questions'] / m['started']:.1f} ({m['questions']} on {br.plural(m['with_questions'], 'ticket')})"
            if m["started"] else "–"),
        row("Median time, first intake to first approval", lambda m: timing(m["to_approval"])),
        row("Median time, first approval to merge", lambda m: timing(m["to_merge"])),
        row("Cost per merged ticket (merged tickets only)", lambda m: br.money(m["cost_merged_only"])),
        row("Cost per merged ticket (all spending ÷ merged)", lambda m: br.money(m["cost_all_in"])),
        row("Low-risk tickets merged", lambda m: m["low_merged"]),
        row("…of those, passed first time (no AI fix round)", lambda m: f"{m['low_clean']} of {m['low_merged']}" if m["low_merged"] else "–"),
    ]
    return table([""] + [h for h, _ in columns], rows)


def cost_table(columns):
    names = set()
    for _, m in columns:
        names |= set(m["cost_by_agent"])
    if not names:
        return "No agent runs recorded.\n"
    rows = [[n] + [br.money(m["cost_by_agent"].get(n, 0)) for _, m in columns] for n in agent_order(names)]
    rows.append(["**Total**"] + [f"**{br.money(m['cost_total'])}**" for _, m in columns])
    return table(["Agent"] + [h for h, _ in columns], rows)


def ticket_table(tickets):
    rows = []
    for t in sorted(tickets, key=lambda t: (t["started"] or FAR, t["issue"])):
        rows.append([ticket_link(t), safe_text(t["title"] or "(title unknown)"), t["outcome"], br.cell(t["risk"]),
                     t["rounds"], br.money(t["cost"])])
    return table(["Ticket", "Title", "Outcome", "Risk", "Rounds", "Est. cost"], rows)


def low_risk_lines(m):
    failed = "".join(f"- {ticket_link(t)}: {', '.join(reasons)}\n" for t, reasons in m["low_exceptions"])
    asked = ", ".join(request_count(t) for t in m["low_you_asked"])
    return (f"Did not pass first time:{chr(10) * 2 + failed if failed else ' none.' + chr(10)}\n"
            f"Passed first time, but you asked for changes: {asked or 'none'}.\n")


def sentence(label, m):
    if not m["started"]:
        return f"**{label}:** no factory tickets."
    parts = [f"{br.plural(m['started'], 'ticket')} started", f"{m['merged']} merged"]
    if m["merged"]:
        done, total = m["round1"]
        if total:
            parts.append(f"{round(100 * done / total)}% of merged tickets approved in review round 1")
        parts.append(f"{br.money(m['cost_merged_only'])} per merged ticket")
    return f"**{label}:** " + ", ".join(parts) + "."


def build_body(week, this, since, repo_url, now):
    """week: (monday, sunday) or None. this: measure for the week, or None."""
    out = []
    links = []
    if repo_url:
        base = f"{repo_url}/blob/factory-reports"
        links = [f"[METRICS.md]({base}/{METRICS_FILE})", f"[INDEX.md]({base}/INDEX.md)"]

    if week:
        label = range_label(*week)
        if this["started"]:
            out.append(sentence(label, this) + "\n\n")
        else:
            out.append("No factory tickets this week.\n\n")
        out.append(sentence("Since the start", since) + "\n\n")
    else:
        out.append(sentence("Since the start", since) + "\n\n")
    out.append(f"Cost is the {COST_LABEL}. Times are in {ZONE_NAME}; "
               f"tickets are shown as they stand on {br.local(now)}.\n")

    columns = []
    if week and this["started"]:
        columns.append(("This week", this))
    if since["started"]:
        columns.append(("Since the start", since))
    if not columns:
        out.append("\nNo factory tickets yet.\n")
    else:
        out.append("\n### Results\n\n" + results_table(columns))
        out.append(f"\n### Estimated cost by agent\n\n{COST_LABEL[0].upper() + COST_LABEL[1:]}.\n\n" + cost_table(columns))
        if week and this["started"]:
            out.append("\n### Tickets this week\n\n" + ticket_table(this["tickets"]))
        low_note = ""
        if since["low_not_merged"]:
            low_note = f"{br.plural(since['low_not_merged'], 'other low-risk ticket')} since the start did not merge (not planned, rejected or still open).\n\n"
        out.append("\n### Low-risk tickets merged: AI fix rounds and your change requests\n\n")
        if week and this["started"]:
            out.append(f"**This week:**\n\n{low_risk_lines(this)}\n")
        out.append(f"**Since the start:**\n\n{low_risk_lines(since)}\n{low_note}")

    out.append("\n" + (" · ".join(links) + "\n" if links else ""))
    return "".join(out).rstrip("\n") + "\n"


# ---------------------------------------------------------------- METRICS.md

METRICS_HEADER = (
    "# Factory metrics\n\n"
    "One section per week, newest first, written by the \"Factory - Metrics\" workflow. "
    f"Cost is the {COST_LABEL}. Nothing here is edited by hand.\n"
)
SECTION = re.compile(r"<!-- week:(\d{4}-\d{2}-\d{2}) -->\n(.*?)<!-- /week:\1 -->\n", re.S)


def update_metrics_file(path, week, body):
    """Puts the section of this week into METRICS.md, replacing an older one."""
    try:
        with open(path, encoding="utf-8") as f:
            sections = {m.group(1): m.group(2) for m in SECTION.finditer(f.read())}
    except OSError:
        sections = {}
    key = week[1].isoformat()
    heading = f"## {range_label(*week)} (week ending {key})\n\n"
    sections[key] = heading + body
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(METRICS_HEADER)
        for k in sorted(sections, reverse=True):
            f.write(f"\n<!-- week:{k} -->\n{sections[k]}<!-- /week:{k} -->\n")


# ---------------------------------------------------------------- main


def repo_url_from(facts):
    for fact in facts.values():
        m = re.match(r"(https://[^/]+/[^/]+/[^/]+)/issues/\d+$", fact.get("url") or "")
        if m:
            return m.group(1)
    return None


def write(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("reports_dir")
    parser.add_argument("--facts", required=True, help="JSON file with the issue facts from gh")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--week-ending", help="the Sunday that ends the week, YYYY-MM-DD (default: the week that just ended)")
    mode.add_argument("--since-start", action="store_true", help="measure everything up to now; no weekly parts, METRICS.md untouched")
    parser.add_argument("--repo-url", help="https://github.com/<owner>/<repo>, for the links to METRICS.md and INDEX.md")
    parser.add_argument("--body", help="write the Markdown body of the issue here")
    parser.add_argument("--title", help="write the title of the issue here")
    args = parser.parse_args()

    week = None
    if not args.since_start:
        try:
            sunday = dt.date.fromisoformat(args.week_ending) if args.week_ending else default_week_ending()
        except ValueError:
            parser.error(f"--week-ending must be YYYY-MM-DD, got '{args.week_ending}'")
        if sunday.weekday() != 6:
            parser.error(f"--week-ending must be a Sunday, but {sunday} is a {sunday:%A}")
        week = (sunday - dt.timedelta(days=6), sunday)

    facts = br.load_facts(args.facts)
    tickets = load_tickets(args.reports_dir, facts)
    now = dt.datetime.now(ZONE)

    if week:
        start, end = midnight(week[0]), midnight(week[1] + dt.timedelta(days=1))
        this = measure([t for t in tickets if t["started"] and start <= t["started"] < end])
        since = measure([t for t in tickets if t["started"] is None or t["started"] < end])
    else:
        this, since = None, measure(tickets)

    repo_url = (args.repo_url or "").rstrip("/") or repo_url_from(facts)
    body = build_body(week, this, since, repo_url, now)
    if args.body:
        write(args.body, body)
    if args.title:
        write(args.title, f"📊 Factory metrics: {range_label(*week)}\n" if week else "📊 Factory metrics: since the start\n")
    if week:
        update_metrics_file(os.path.join(args.reports_dir, METRICS_FILE), week, body)
        print(f"wrote {os.path.join(args.reports_dir, METRICS_FILE)} (week ending {week[1]})")
    print(f"measured {br.plural(since['started'], 'ticket')}" + (f", {this['started']} in the week" if week else ""))


if __name__ == "__main__":
    main()
