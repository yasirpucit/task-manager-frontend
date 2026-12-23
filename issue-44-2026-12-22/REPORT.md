# #44: Tasks Description Update

[Issue #44](https://github.com/yasirpucit/task-manager-frontend/issues/44) · [PR #45](https://github.com/yasirpucit/task-manager-frontend/pull/45)

| | |
|---|---|
| Outcome | Merged |
| Risk | low |
| Review rounds | 1 |
| Started | 22 Dec 2026, 12:00 (Asia/Qatar) |
| Finished | 22 Dec 2026, 12:04 (Asia/Qatar) |
| Total time | 3 min 59 s |
| Cost | $0.58, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 22 Dec 2026, 12:00 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51016698167) |
| 22 Dec 2026, 12:02 | build (new) | – | done, 2 files, +132/-18 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51016841141) |
| 22 Dec 2026, 12:03 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51017254490) |
| 22 Dec 2026, 12:04 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51017254490) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 22 Dec 2026, 12:00 | ready | low | 0 | no |

**Reason (ready):** The ticket is clear and fits in one small PR. The change goes in the Tasks table description cell. The tooltip primitive and provider already exist. No product decisions are open: the ticket allows "..." or a similar truncation.

<details><summary>Final spec (22 Dec 2026, 12:00)</summary>

#### Goal
In the Tasks table, show a long task description truncated with an ellipsis, and show the full text in a scrollable tooltip on hover or focus.

#### Acceptance criteria
1. In the Title column, the description is clamped to a short preview (a single line with a max width, or `line-clamp-2`). Long text ends in "…" via CSS and never grows the row height.
2. Hovering or keyboard-focusing the description opens a tooltip with the complete description.
3. The tooltip content has a max height (e.g. `max-h-60 overflow-y-auto`) and a max width, and wraps long text (`break-words whitespace-pre-wrap`), so very long descriptions scroll.
4. Empty or missing descriptions render nothing and have no tooltip.
5. Short descriptions still display in full, and the tooltip may still show.

#### Plan
- `src/pages/Tasks.tsx` (~line 292): replace the plain description div with `Tooltip`, `TooltipTrigger asChild` and `TooltipContent`, imported from `@/components/ui/tooltip`.
  - The trigger is the description element. Give it `truncate`/`line-clamp-2`, `max-w-xs`, and `tabIndex={0}` so keyboard users can reach it.
  - Render it only when `task.description` is non-empty.
  - `TooltipProvider` is already mounted in `App.tsx`. In tests, wrap the page in a `TooltipProvider`.
  - Radix tooltip content isn't hoverable by default. To let users scroll it with the mouse, keep the tooltip open while the pointer is over it. If that isn't practical, use a Radix Popover/HoverCard only if it already exists in `src/components/ui/`. Otherwise keep the tooltip and rely on the scrollable content.
- Don't change the `ui/` primitives unless needed.

#### Tests to add or update
- Add to `src/pages/__tests__/Tasks.test.tsx`, following its existing pattern and wrapping in `TooltipProvider`.
  - A long description renders with the truncation class.
  - Hovering or focusing it shows the full text in a tooltip (`findByRole("tooltip")`).
  - A task with no description renders no trigger.
- Keep the existing tests passing.

#### Out of scope
- Changes to other tables, such as Users.
- Description editing.
- API changes.
- New packages.

</details>

## Round 1

**Build (new), 22 Dec 2026, 12:02:** done, 2 files, +132/-18 · Truncate task descriptions and show full text in tooltip  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

Long task descriptions in the Tasks table now show as one line ending in "…", and the full text appears in a tooltip that scrolls when it's long. All checks in `scripts/checks.sh` pass: lint, typecheck, 116 tests and the build.

**What changed in `src/pages/Tasks.tsx` (Title column)**
- **Short preview:** the description is cut to a single line with a max width (Tailwind `truncate max-w-xs`), so a long description can no longer make the row taller. Short descriptions still show in full.
- **Tooltip with the full text:** it opens on hover or when the description gets keyboard focus. Keyboard users can reach it because the description now has `tabIndex={0}` and a focus ring.
- **Long text scrolls:** the tooltip has a max height and width (`max-h-60 max-w-sm`), scrolls vertically and wraps long text (`overflow-y-auto whitespace-pre-wrap break-words`). Radix tooltips stay open while the pointer is over them by default, so users can scroll with the mouse. I didn't change the shared `ui/` tooltip component; the page uses it as it is.
- **No description:** an empty or missing description renders nothing and has no tooltip.

**Tests (`src/pages/__tests__/Tasks.test.tsx`)**
- The page is now wrapped in `TooltipProvider` in the tests. All existing tests still pass.
- Five new tests cover the acceptance criteria:
  - a long description gets the truncation classes and can be focused;
  - hovering shows a tooltip with the full text and the scroll/wrap classes;
  - focusing with the keyboard shows the tooltip;
  - an empty or missing description renders no trigger and no tooltip;
  - a short description is visible in full.

**Not done:** the scrolling and the "…" truncation are only checked through CSS classes. The tests run in a simulated browser that does no real layout, so neither was checked by eye in a real browser.

</details>

**Checks, 22 Dec 2026, 12:03:** checks passed

### Review (22 Dec 2026, 12:04)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

No findings. The diff meets every acceptance criterion in the spec.

- **Truncation (criterion 1):** the description is clamped to one line with `truncate max-w-xs`, so it ends in an ellipsis and can't grow the row.
- **Tooltip on hover or focus (criterion 2):** `Tooltip`, `TooltipTrigger asChild` and `TooltipContent` wrap the description. It has `tabIndex={0}` and a focus ring, so keyboard users can reach it.
- **Scrollable content (criterion 3):** the tooltip content has `max-h-60 max-w-sm overflow-y-auto whitespace-pre-wrap break-words`. The base `TooltipContent` also sets `overflow-hidden`. I think the `overflow-y-auto` override still takes effect, but I only checked that by reasoning about Tailwind's class order. I didn't run the app.
- **Empty or missing descriptions (criterion 4):** `task.description?.trim() ? … : null` renders nothing for empty, whitespace-only or missing text.
- **Short descriptions (criterion 5):** they still display in full, and the tooltip may still show.

The tests cover the truncation class, hover, keyboard focus, empty and missing descriptions, and a short description. They wrap the page in `TooltipProvider`, as the spec asks.

The change touches only `Tasks.tsx` and its test file. It adds no `ui/` edits, no API calls and no new packages. I didn't run the tests.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

Tasks table descriptions now truncate to one line with an ellipsis. The full text shows in a scrollable tooltip on hover or keyboard focus. Empty or missing descriptions render nothing. The change touches only Tasks.tsx and its test file, about 150 lines. It adds no API changes, no new packages and no sensitive paths. The code reviewer passed it, and the security and tests reviewers were skipped for low risk. The tests cover each acceptance criterion. The reviewer didn't run the tests or the app.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 22 Dec 2026, 12:00 | intake | claude-sonnet-5-5 | 7 | 12 s | $0.03 |
| 22 Dec 2026, 12:02 | build (new) | claude-opus-5-5 | 19 | 1 min 17 s | $0.48 |
| 22 Dec 2026, 12:04 | reviewer: code | claude-sonnet-5-5 | 3 | 8 s | $0.03 |
| 22 Dec 2026, 12:04 | approver | claude-sonnet-5-5 | 8 | 5 s | $0.03 |
| **Total** | 4 runs | | 37 | 1 min 41 s | **$0.58** |

<!-- factory-report-summary {"issue": 44, "folder": "issue-44-2026-12-22", "title": "Tasks Description Update", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/44", "pr": 45, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/45", "outcome": "Merged", "risk": "low", "rounds": 1, "started": "2026-12-22T09:00:17+00:00", "finished": "2026-12-22T09:04:16+00:00", "cost": 0.5767, "has_report": true} -->
