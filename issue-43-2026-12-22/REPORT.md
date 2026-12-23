# #43: Add a "Copy task ID" button to the task details view

[Issue #43](https://github.com/yasirpucit/task-manager-frontend/issues/43)

| | |
|---|---|
| Outcome | Not planned |
| Risk | low |
| Review rounds | 0 |
| Started | 22 Dec 2026, 11:52 (Asia/Qatar) |
| Finished | 22 Dec 2026, 11:55 (Asia/Qatar) |
| Total time | 3 min 15 s |
| Cost | $0.06, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 22 Dec 2026, 11:52 | intake | – | needs_human: 3 questions | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51015216460) |
| 22 Dec 2026, 11:55 | intake | – | reject (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51015837869) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 22 Dec 2026, 11:52 | needs_human | low | 3 | no |
| 22 Dec 2026, 11:55 | reject | low | 0 | no |

**Questions asked:**

- 22 Dec 2026, 11:52: There is no task details view in the app today. Should the copy button go in the Edit task modal (TaskFormModal, shown only when editing), or do you want a new read-only details view? A new view needs its own ticket.
- 22 Dec 2026, 11:52: If it goes in the Edit modal, is it OK to show the task ID there as read-only text with the copy button next to it? Today the ID is not shown anywhere.
- 22 Dec 2026, 11:52: Alternatively, should the button go in the Tasks table as a new column or in the row actions?

**Reason (reject):** The ticket refers to a "task details view" that doesn't exist in this app. The earlier questions asked where the button should go: the Edit modal, a new view, or the table. The human didn't answer them. They replied that the requirement is vague and should be rejected, so I'm closing it. A new ticket could name the exact placement, for example "show a read-only task ID with a copy button in the Edit task modal".

<details><summary>Final spec (22 Dec 2026, 11:55)</summary>

N/A. The ticket is rejected, so no spec was written.

</details>

## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 22 Dec 2026, 11:52 | intake | claude-sonnet-5-5 | 7 | 8 s | $0.05 |
| 22 Dec 2026, 11:55 | intake | claude-sonnet-5-5 | 3 | 4 s | $0.01 |
| **Total** | 2 runs | | 10 | 13 s | **$0.06** |

<!-- factory-report-summary {"issue": 43, "folder": "issue-43-2026-12-22", "title": "Add a \"Copy task ID\" button to the task details view", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/43", "pr": null, "pr_url": null, "outcome": "Not planned", "risk": "low", "rounds": 0, "started": "2026-12-22T08:52:14+00:00", "finished": "2026-12-22T08:55:29+00:00", "cost": 0.0631, "has_report": true} -->
