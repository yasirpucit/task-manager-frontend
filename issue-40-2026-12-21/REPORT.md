# #40: Show "Overdue" badge on tasks past their due date

[Issue #40](https://github.com/yasirpucit/task-manager-frontend/issues/40)

| | |
|---|---|
| Outcome | Not planned |
| Risk | low |
| Review rounds | 0 |
| Started | 21 Dec 2026, 15:44 (Asia/Qatar) |
| Finished | 21 Dec 2026, 16:31 (Asia/Qatar) |
| Total time | 46 min 36 s |
| Cost | $0.06, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 21 Dec 2026, 15:44 | intake | – | needs_human: 3 questions | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50803367872) |
| 21 Dec 2026, 16:31 | intake | – | reject (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50811613888) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 21 Dec 2026, 15:44 | needs_human | medium | 3 | no |
| 21 Dec 2026, 16:31 | reject | low | 0 | no |

**Questions asked:**

- 21 Dec 2026, 15:44: Does the backend API return a due date on tasks? If so, what is the exact field name and date format (e.g. `dueDate`, ISO string)?
- 21 Dec 2026, 15:44: If the API has no due date yet, should this ticket wait for a backend change, or should it be closed?
- 21 Dec 2026, 15:44: Should the task create/edit form also get a due date input, or is that a separate ticket?

**Reason (reject):** The ticket depends on a due date that the `Task` type and API layer don't have, and this repo can't change the API. The acceptance criteria are also vague ("Showing the overdue badge properly"). The ticket author asked for it to be rejected when resuming and didn't answer the questions. Reopen it after the backend exposes a due date, with the field name and format and testable acceptance criteria.

<details><summary>Final spec (21 Dec 2026, 16:31)</summary>

Not built. The Task type has no due date field, so the Overdue badge can't be built from existing data.

</details>

## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 21 Dec 2026, 15:44 | intake | claude-sonnet-5-5 | 7 | 8 s | $0.05 |
| 21 Dec 2026, 16:31 | intake | claude-sonnet-5-5 | 3 | 5 s | $0.01 |
| **Total** | 2 runs | | 10 | 13 s | **$0.06** |

<!-- factory-report-summary {"issue": 40, "folder": "issue-40-2026-12-21", "title": "Show \"Overdue\" badge on tasks past their due date", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/40", "pr": null, "pr_url": null, "outcome": "Not planned", "risk": "low", "rounds": 0, "started": "2026-12-21T12:44:42+00:00", "finished": "2026-12-21T13:31:18+00:00", "cost": 0.0592, "has_report": true} -->
