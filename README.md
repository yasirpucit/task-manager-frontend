# Factory reports

Records and reports written by the software factory. Nothing here is edited by hand.

- **[INDEX.md](INDEX.md)**: every factory ticket, newest first, with outcome, risk, rounds, time and estimated cost.
- **issue-N-YYYY-MM-DD/REPORT.md**: the full story of one ticket: timeline, intake, each review round, agent usage.
- **issue-N-YYYY-MM-DD/*.json**: the raw records each factory step saved (intake, build, gate, review, error).

Reports are rebuilt automatically when a factory issue is closed. To rebuild them by hand:
Actions → Factory - Report → Run workflow → `all` (or an issue number).

Costs are estimated API-equivalent costs; the factory runs on the Pro plan and is not billed per run.
