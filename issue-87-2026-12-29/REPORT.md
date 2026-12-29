# #87: Tooltip Addition In Task Buttons

[Issue #87](https://github.com/yasirpucit/task-manager-frontend/issues/87) · [PR #88](https://github.com/yasirpucit/task-manager-frontend/pull/88)

| | |
|---|---|
| Outcome | Merged |
| Risk | low |
| Review rounds | 1 |
| Started | 29 Dec 2026, 23:53 (Asia/Qatar) |
| Finished | 29 Dec 2026, 23:58 (Asia/Qatar) |
| Total time | 4 min 34 s |
| Cost | $0.61, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 29 Dec 2026, 23:53 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52611477651) |
| 29 Dec 2026, 23:55 | build (new) | – | done, 4 files, +118/-22 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52611624438) |
| 29 Dec 2026, 23:57 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52612002871) |
| 29 Dec 2026, 23:58 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52612002871) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 29 Dec 2026, 23:53 | ready | low | 0 | no |

**Reason (ready):** The goal is clear and testable, and the change fits in one low-risk PR touching two pages. The tooltip components are already in use in the repo. The ticket is slightly ambiguous about which button it means, so the spec covers both task-creation buttons, "New task" on the Dashboard and "Add Task" on the Tasks page.

<details><summary>Final spec (29 Dec 2026, 23:53)</summary>

#### Goal
Hovering or keyboard-focusing the button that creates a task shows a tooltip "Create a new task".

Interpretation: the ticket says "New Task button" and the title says "Task Buttons". The Dashboard has a "New task" button (`PageHeader`). The Tasks page has an "Add Task" button that does the same job. Both get the same tooltip.

#### Acceptance criteria
1. On the Dashboard, hovering or focusing the "New task" header button shows a tooltip with the text "Create a new task".
2. On the Tasks page, hovering or focusing the "Add Task" button shows the same tooltip.
3. Click behaviour is unchanged. The Dashboard button still navigates to the create-task flow. The Tasks button still opens the Add New Task modal.
4. The buttons keep their visible labels and accessible names ("New task" and "Add Task"). Do not add an `aria-label` that overrides them.

#### Plan
- `src/pages/Dashboard.tsx`: in `PageHeader`, wrap the "New task" `Button` in `Tooltip` > `TooltipTrigger asChild` and add `TooltipContent` with "Create a new task". The tooltip imports are already in the file. `TooltipProvider` is already mounted in `App.tsx`.
- `src/pages/Tasks.tsx`: wrap the `triggerButton` `Button` in the same tooltip pattern. `Tooltip`, `TooltipContent` and `TooltipTrigger` are already imported.
- Check how `TaskFormModal` (`src/components/common/TaskFormModal.tsx`) renders `triggerButton`, probably inside `DialogTrigger asChild`. The tooltip must not break the dialog opening. If nesting `asChild` is a problem, put the tooltip inside the trigger or compose the refs correctly.
- Do not edit `src/components/ui/*`.

#### Tests to add or update
- `src/pages/__tests__/Tasks.test.tsx`: hover or focus "Add Task" and expect the tooltip text "Create a new task". The test already wraps the page in `TooltipProvider`. Also check that clicking still opens the modal.
- Dashboard test (add one in `src/pages/__tests__/` if none exists, following the existing patterns, with `@/api/*` mocked and `TooltipProvider` wrapped around the page): hover or focus "New task" and expect the tooltip.

#### Out of scope
- Tooltips on other buttons, including the "Create task" empty-state button and the Users page buttons.
- Any change to the tooltip component styles.
- Any change to the button labels.

</details>

## Round 1

**Build (new), 29 Dec 2026, 23:55:** done, 4 files, +118/-22 · Add "Create a new task" tooltip to task creation buttons  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

Both buttons that create a task now show a "Create a new task" tooltip when you hover over them or tab to them. All checks pass: lint, 153 tests and the build.

**What changed**
- **Dashboard (`src/pages/Dashboard.tsx`):** the "New task" header button has the tooltip. The page header now has its own tooltip provider, the same way the Dashboard's existing tooltip does.
- **Tasks page (`src/pages/Tasks.tsx`):** the "Add Task" button has the same tooltip. This button opens the add-task dialog, so the tooltip wraps the whole dialog component rather than just the button; wrapping only the button would have stopped the dialog from opening.
- Clicking either button does exactly what it did before, and the buttons keep their names ("New task", "Add Task"). I didn't add any `aria-label`.
- I didn't touch the shared UI components or the button labels.

**Tests**
- **`src/pages/__tests__/Dashboard.test.tsx`:** checks the tooltip appears on hover and on keyboard focus, and that the button is still named "New task" with no `aria-label`. The existing test that clicking opens the create-task flow still passes.
- **`src/pages/__tests__/Tasks.test.tsx`:** the same hover, focus and name checks, plus a new test that clicking "Add Task" still opens the "Add New Task" dialog.

</details>

**Checks, 29 Dec 2026, 23:57:** checks passed

### Review (29 Dec 2026, 23:58)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

The diff meets all four acceptance criteria, and I found no blockers.

- **Criteria 1 and 2:** Both buttons now sit inside `Tooltip` > `TooltipTrigger asChild`, with `TooltipContent` reading "Create a new task". The Dashboard and Tasks pages each get the tooltip.
- **Criterion 3 (click behaviour):** In `src/components/common/taskFormModal.tsx:53`, `DialogTrigger asChild` wraps `triggerButton`. On the Tasks page that is `TooltipTrigger asChild` around the `Button`. Radix `Slot` composes the props and refs through both layers, so the dialog should still open. The new "still opens the Add New Task modal on click" test covers this, but I did not run it. The Dashboard `onClick` is untouched.
- **Criterion 4 (accessible names):** No `aria-label` was added. The tests assert the accessible names and the absence of `aria-label`.
- **Tests:** The new tests cover hover and keyboard focus on both pages, plus the click-opens-modal check on the Tasks page.

Findings:

[nit] src/pages/Dashboard.tsx:107 - This adds a `TooltipProvider` even though `App.tsx` already mounts one, and the spec says it is already mounted. It matches the existing pattern at line 392 and it is harmless. It is only needed if the Dashboard test renders without a provider. Otherwise drop it.

[nit] src/pages/Tasks.tsx:269 - After the Add Task dialog closes, Radix returns focus to the trigger. That focus can reopen the tooltip, which is a known Radix behaviour and only cosmetic. Ignore it unless it bothers users.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

Adds a "Create a new task" tooltip to the Dashboard "New task" button and the Tasks page "Add Task" button. It uses the existing Tooltip components, and click behaviour and accessible names are unchanged. The code reviewer passed it with two nits. Tests were added for both pages. Security and tests reviewers were skipped for low risk. The change is small (140 lines) and touches no sensitive paths.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 29 Dec 2026, 23:53 | intake | claude-sonnet-5-5 | 9 | 16 s | $0.08 |
| 29 Dec 2026, 23:55 | build (new) | claude-opus-5-5 | 14 | 1 min 20 s | $0.41 |
| 29 Dec 2026, 23:58 | reviewer: code | claude-sonnet-5-5 | 8 | 14 s | $0.08 |
| 29 Dec 2026, 23:58 | approver | claude-sonnet-5-5 | 7 | 4 s | $0.05 |
| **Total** | 4 runs | | 38 | 1 min 54 s | **$0.61** |

<!-- factory-report-summary {"issue": 87, "folder": "issue-87-2026-12-29", "title": "Tooltip Addition In Task Buttons", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/87", "pr": 88, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/88", "outcome": "Merged", "risk": "low", "rounds": 1, "started": "2026-12-29T20:53:40+00:00", "finished": "2026-12-29T20:58:14+00:00", "cost": 0.6143, "has_report": true} -->
