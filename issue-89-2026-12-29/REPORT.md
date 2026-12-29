# #89: Add User Button Tooltip

[Issue #89](https://github.com/yasirpucit/task-manager-frontend/issues/89) · [PR #90](https://github.com/yasirpucit/task-manager-frontend/pull/90)

| | |
|---|---|
| Outcome | Merged |
| Risk | low |
| Review rounds | 1 |
| Started | 30 Dec 2026, 00:10 (Asia/Qatar) |
| Finished | 30 Dec 2026, 00:14 (Asia/Qatar) |
| Total time | 4 min 4 s |
| Cost | $0.37, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 30 Dec 2026, 00:10 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52614317263) |
| 30 Dec 2026, 00:11 | build (new) | – | done, 2 files, +97/-6 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52614465662) |
| 30 Dec 2026, 00:13 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52614791904) |
| 30 Dec 2026, 00:14 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52614791904) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 30 Dec 2026, 00:10 | ready | low | 0 | no |

**Reason (ready):** The goal is clear, and the codebase already has an identical pattern in `Tasks.tsx`. The change fits one component, `userFormModal.tsx`, which only `Users.tsx` uses. The tooltip copy "Create a new user" mirrors the existing "Create a new task" copy.

<details><summary>Final spec (30 Dec 2026, 00:10)</summary>

#### Goal
Hovering or keyboard-focusing the "Add User" button on the Users page shows a tooltip above it saying "Create a new user".

#### Acceptance criteria
1. Hovering or focusing the "Add User" button on `/users` shows a tooltip with the text "Create a new user".
2. The tooltip appears above the button (`side="top"`).
3. Clicking the button still opens the "Add New User" dialog, and the button is still disabled while `usersLoading` is true.
4. The Edit mode of `UserFormModal` is unchanged (no trigger, no tooltip).

#### Plan
- `src/components/common/userFormModal.tsx`: import `Tooltip`, `TooltipContent` and `TooltipTrigger` from `@/components/ui/tooltip`. In create mode, wrap the existing trigger like this:
  - `<Tooltip><TooltipTrigger asChild><DialogTrigger asChild><Button .../></DialogTrigger></TooltipTrigger><TooltipContent side="top">Create a new user</TooltipContent></Tooltip>`
  - Keep it inside `<Dialog>`.
  - Follow the pattern in `src/pages/Tasks.tsx` (lines ~269-292), which does the same for the Add Task button.
  - `TooltipProvider` already exists in `App.tsx`.
  - Don't hand-edit `src/components/ui/`.

#### Tests to add or update
- `src/pages/__tests__/Users.test.tsx` already wraps the page in `TooltipProvider`. Add a test that hovers the "Add User" button with `userEvent.hover` and asserts that `findByRole("tooltip")` or the text "Create a new user" appears.
- Add a test that clicking the button still opens the "Add New User" dialog.

#### Out of scope
- Tooltips on other buttons.
- Changing the Add Task tooltip.
- Showing the tooltip on the disabled (loading) button.

</details>

## Round 1

**Build (new), 30 Dec 2026, 00:11:** done, 2 files, +97/-6 · Add "Create a new user" tooltip to Add User button  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The "Add User" button on the Users page now shows a "Create a new user" tooltip above it when you hover over it or tab to it. `bash scripts/checks.sh` passed: lint, typecheck, all 158 tests and the build.

**Change (`src/components/common/userFormModal.tsx`):** in create mode, the button is now wrapped in a tooltip set to appear above it. This copies how the "Add Task" button's tooltip is built in `Tasks.tsx`. The button keeps its "Add User" name, still opens the "Add New User" dialog, and is still disabled while users are loading. Edit mode has no button, so it gets no tooltip.

**Tests (`src/pages/__tests__/Users.test.tsx`):** a new "Add User tooltip" group has five tests, one or more per acceptance criterion:
- Hovering shows the tooltip, it sits above the button, and the button's name stays "Add User".
- Keyboard focus shows the tooltip.
- Clicking still opens the "Add New User" dialog.
- The button is disabled while users are loading.
- The Edit dialog has no "Add User" button and no tooltip text.

</details>

**Checks, 30 Dec 2026, 00:13:** checks passed

### Review (30 Dec 2026, 00:14)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

I found no problems in the diff, and every acceptance criterion in the spec is met. I read the diff and the imports and helpers in `Users.test.tsx`. I did not run the tests, lint or typecheck.

- **Criteria 1 and 2:** The tooltip reads "Create a new user", it has `side="top"`, and it shows on hover and on keyboard focus.
- **Criterion 3:** The `DialogTrigger` and `Button` are unchanged, so clicking still opens the dialog. `triggerDisabled` still applies to the button.
- **Criterion 4:** The tooltip sits inside the `isCreate` block, so Edit mode is untouched.
- **Tests:** `Users.test.tsx` already imports `within`, `userEvent` and `TooltipProvider`, and the new tests cover each criterion.
- **Scope:** The diff changes only `userFormModal.tsx` and `Users.test.tsx`.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

Adds a "Create a new user" tooltip (side=top) to the Add User button in userFormModal.tsx. It follows the existing Tasks.tsx pattern. Edit mode and the dialog trigger are unchanged. Tests were added in Users.test.tsx. The code reviewer passed it, and the security and tests reviewers were skipped for low risk. The change is 103 lines, touches no sensitive paths, and needs no new API or packages.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 30 Dec 2026, 00:10 | intake | claude-sonnet-5-5 | 8 | 13 s | $0.05 |
| 30 Dec 2026, 00:11 | build (new) | claude-opus-5-5 | 14 | 1 min 3 s | $0.28 |
| 30 Dec 2026, 00:14 | reviewer: code | claude-sonnet-5-5 | 4 | 6 s | $0.02 |
| 30 Dec 2026, 00:14 | approver | claude-sonnet-5-5 | 7 | 5 s | $0.02 |
| **Total** | 4 runs | | 33 | 1 min 26 s | **$0.37** |

<!-- factory-report-summary {"issue": 89, "folder": "issue-89-2026-12-29", "title": "Add User Button Tooltip", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/89", "pr": 90, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/90", "outcome": "Merged", "risk": "low", "rounds": 1, "started": "2026-12-29T21:10:04+00:00", "finished": "2026-12-29T21:14:08+00:00", "cost": 0.3656, "has_report": true} -->
