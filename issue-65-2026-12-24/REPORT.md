# #65: Dashboard Bar Chart Implementation

[Issue #65](https://github.com/yasirpucit/task-manager-frontend/issues/65) · [PR #66](https://github.com/yasirpucit/task-manager-frontend/pull/66)

| | |
|---|---|
| Outcome | Merged |
| Risk | medium |
| Review rounds | 4 |
| Started | 24 Dec 2026, 16:12 (Asia/Qatar) |
| Finished | 24 Dec 2026, 16:39 (Asia/Qatar) |
| Total time | 26 min 15 s |
| Cost | $2.38, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 24 Dec 2026, 16:12 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51592111624) |
| 24 Dec 2026, 16:15 | build (new) | – | done, 2 files, +192/-0 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51592238887) |
| 24 Dec 2026, 16:16 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51592649157) |
| 24 Dec 2026, 16:17 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51592649157) |
| 24 Dec 2026, 16:22 | build (fix) | 1 | done, 2 files, +219/-0 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51593539085) |
| 24 Dec 2026, 16:24 | gate | 2 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51593917467) |
| 24 Dec 2026, 16:25 | review | 2 | changes -> fix | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51593917467) |
| 24 Dec 2026, 16:27 | build (fix) | 2 | done, 2 files, +267/-1 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51594388543) |
| 24 Dec 2026, 16:28 | gate | 3 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51594670265) |
| 24 Dec 2026, 16:29 | review | 3 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51594670265) |
| 24 Dec 2026, 16:36 | build (fix) | 3 | done, 2 files, +270/-1 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51595574759) |
| 24 Dec 2026, 16:37 | gate | 4 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51596125781) |
| 24 Dec 2026, 16:39 | review | 4 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51596125781) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 24 Dec 2026, 16:12 | ready | low | 0 | no |

**Reason (ready):** The goal is clear: one bar chart at the bottom of the Dashboard showing every task status. The data (`taskDistribution`) is already fetched in `Dashboard.tsx`. `recharts` and the shadcn `chart.tsx` helper are already in the repo, so no new package is needed. The change touches one page and stays well under 200 lines, so risk is low.

<details><summary>Final spec (24 Dec 2026, 16:12)</summary>

#### Goal
Add a "Task Distribution" bar chart as a new full-width card at the bottom of the Dashboard, with one bar per task status.

#### Acceptance criteria
1. Below the existing Recent Tasks / Task Distribution grid, the Dashboard shows a new full-width card titled "Task Distribution Chart" (it must be distinct from the existing progress-bar card, which stays as is).
2. The card contains a bar chart with one bar for each status in `DISTRIBUTION_ORDER` (Pending, In Progress, Completed, Cancelled). Each bar is labelled with `TASK_STATUS_LABELS`, and its height is the count from `taskAnalytics.taskDistribution[status]`. A missing or non-numeric count shows as 0, so all four statuses always appear.
3. Hovering a bar shows a tooltip with the status label and the count.
4. The chart is accessible. The chart container has `role="img"` and an `aria-label` that summarises the counts, for example "Task distribution: Pending 2, In Progress 3, Completed 5, Cancelled 0".
5. Empty state: if `taskDistribution` is missing or `totalTasks` is 0, the card shows the text "No tasks to display" and no chart.
6. Loading and error behaviour is unchanged. The skeleton may get a third placeholder card, but the page-level error message stays the same.
7. The chart works in light and dark mode. Use the existing HSL tokens or the existing status colours, with no hardcoded hex values.

#### Plan
- `src/pages/Dashboard.tsx`:
  - Build `chartData` from `DISTRIBUTION_ORDER`, as `{ status, label, count }`, with the same null-safe `Number(...)` handling the existing card uses.
  - Add a `<Card>` after the current 2-column grid. Use the `ChartContainer` and `ChartTooltip` / `ChartTooltipContent` helpers from `@/components/ui/chart` with `recharts` `BarChart`, `Bar`, `XAxis`, `YAxis` (integer ticks, `allowDecimals={false}`) and `CartesianGrid`.
  - Colour each bar by status, using `Cell` or a ChartConfig with CSS variables. Reuse the same colour meaning as `DISTRIBUTION_BAR_COLORS`.
  - Add the aria-label and the empty state.
  - Optionally add one more skeleton card to `DashboardSkeleton`.
- `recharts` and `src/components/ui/chart.tsx` already exist, so no new packages are needed. Do not hand-edit `chart.tsx` unless it turns out to be required.

#### Tests to add or update
- Update `src/pages/__tests__/Dashboard.test.tsx`, or create it following the `Tasks.test.tsx` pattern. Mock `@/api/dashboardApi`.
- jsdom has no layout, so `ResponsiveContainer` renders nothing. Mock `ResizeObserver` in the test, or mock `recharts`' `ResponsiveContainer` to a fixed size.
- Test that the chart card heading renders.
- Test that the `role="img"` aria-label contains all four statuses with the right counts.
- Test that a missing status shows as 0.
- Test that the empty state shows "No tasks to display" when `totalTasks` is 0 or `taskDistribution` is undefined.
- Make sure the existing Dashboard tests still pass. In particular, queries for the existing progress bars must not collide with the new chart's text. Scope queries if needed.
- The Dashboard route already exists in `e2e/smoke.spec.ts`, so no change is needed there.

#### Out of scope
- Changes to the API or to the shape of the data.
- Changes to the existing progress-bar Task Distribution card, the stat cards or the Recent Tasks card.
- Chart filters, date ranges, click-through to the Tasks page, and charts for priority or users.
- Adding packages.

</details>

## Round 1

**Build (new), 24 Dec 2026, 16:15:** done, 2 files, +192/-0 · Add task distribution bar chart to the Dashboard  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

I added a full-width "Task Distribution Chart" card at the bottom of the Dashboard. It shows one bar for each task status: Pending, In progress, Completed and Cancelled. All checks pass (lint, typecheck, 146 tests, build). The hover tooltip has no automated test, and the chart was not opened in a browser.

**What's on the card**
- **Bars:** each bar's height is that status's count. A missing or non-numeric count shows as 0, so all four statuses always appear. The vertical axis only shows whole numbers.
- **Colours:** each bar uses the same colour meaning as the existing progress-bar card, built from the theme colours (no hex values), so it works in light and dark mode. In dark mode the Cancelled bar is a darker red than the progress-bar card uses.
- **Tooltip:** hovering a bar shows the status name and a "Tasks" line with the count. It uses the existing chart helper, adjusted so a count of 0 still shows (the helper hides zeros by default).
- **Accessibility:** the chart is marked as an image with a summary such as "Task distribution: Pending 2, In progress 3, Completed 5, Cancelled 0". The spec's example said "In Progress", but the app's existing label is "In progress", so the summary uses that.
- **Empty state:** if the distribution is missing or there are 0 tasks, the card shows "No tasks to display" and no chart.
- **Loading and errors:** the loading skeleton has one more placeholder card for the chart. The error message is unchanged.

The existing progress-bar card, stat cards and Recent Tasks card are untouched. All changes are in `src/pages/Dashboard.tsx` and its test file.

**Tests** (`src/pages/__tests__/Dashboard.test.tsx`)
The test environment can't measure layout, so the tests give the chart a fixed size. New tests cover:
- the card heading
- the accessible summary with all four counts, and the axis labels in order
- a missing or non-numeric status showing as 0
- the empty state when there are 0 tasks and when the distribution is missing

The existing Dashboard tests still pass without changes.

Bar colours are also not checked by the tests: bars animate in from zero height in the test environment, so I removed that assertion.

</details>

**Checks, 24 Dec 2026, 16:16:** checks passed

### Review (24 Dec 2026, 16:17)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

The diff meets every acceptance criterion in the spec. I read the diff and the surrounding code but did not run the tests, lint or typecheck.

- **Card and chart (criteria 1 and 2):** The new "Task Distribution Chart" card sits after the existing grid. It has one bar per `DISTRIBUTION_ORDER` status, labelled from `TASK_STATUS_LABELS`. A missing or non-numeric count becomes 0.
- **Tooltip (criterion 3):** A tooltip is wired in. It shows the status label from the x-axis category and the count.
- **Accessibility (criterion 4):** The container has `role="img"` and an `aria-label` that lists every count.
- **Empty state (criterion 5):** "No tasks to display" shows when `taskDistribution` is missing or `totalTasks` is 0, and the chart doesn't render.
- **Loading and error (criterion 6):** Error handling is unchanged. The skeleton gains a third placeholder card, and the existing skeleton test only asserts that skeletons exist, so it should still pass.
- **Colours (criterion 7):** Bars use `hsl(var(--…))` tokens with no hex values.
- **Tests:** The new tests cover the heading, the aria-label counts, a missing or non-numeric status as 0, and both empty states. They scope queries to the chart card.

[nit] src/pages/Dashboard.tsx:48 - The new `toCount` helper repeats the null-safe `Number(...)` logic already inline in the progress-bar card (around line 423). The spec asked for the same handling, so this is acceptable. Optionally reuse `toCount` there, but the spec puts that card out of scope, so leaving it is also fine.

[nit] src/pages/__tests__/Dashboard.test.tsx:175 - No test covers the hover tooltip (criterion 3). The spec's test list doesn't require one, and jsdom makes it awkward. Optionally add a tooltip test.

[nit] src/pages/Dashboard.tsx:68 - Completed uses `--accent`, which is the same green as `--success`. `--success` would express the intent better, but the value is identical, so nothing breaks.

[nit] src/pages/Dashboard.tsx:462 - The card says "Task Distribution Chart", which the spec asked for. The labels read "In progress" rather than the spec's example "In Progress". That comes from `TASK_STATUS_LABELS`, as the spec instructs.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

Adds a "Task Distribution Chart" bar chart card at the bottom of the Dashboard, using the existing recharts and shadcn chart helper. It covers every acceptance criterion: one bar per status, tooltip, role=img with aria-label, "No tasks to display" empty state, and HSL tokens only. Only Dashboard.tsx and its test changed (192 lines). No new packages, API changes or sensitive paths. The code reviewer passed it with nits only. The security and tests reviewers were skipped for low risk. I didn't run the tests myself.


## Round 2

**Build (fix), 24 Dec 2026, 16:22:** done, 2 files, +219/-0 · Add task distribution bar chart to the Dashboard  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

I added comments explaining the bar chart code, as the human reviewer asked. Only comments changed, so the chart works exactly as before.

**`src/pages/Dashboard.tsx`** — new comments cover:
- **Chart settings (`DISTRIBUTION_CHART_CONFIG`):** it reuses the same status colours as the existing progress-bar card, uses the theme colour tokens so it works in light and dark mode, and how each bar finds its colour.
- **`toCount`:** a missing or non-numeric count becomes 0, so all four status bars always show.
- **The values behind the chart:** the chart data (one row per status, in a fixed order), the screen-reader summary of the counts, and the rule for when the chart is shown instead of the empty state.
- **The page markup:** the loading placeholder card, the chart card, the empty state, the chart wrapper, and each part of the chart (grid lines, x axis, whole-number y axis, hover tooltip, coloured bars).

**`src/pages/__tests__/Dashboard.test.tsx`** — I added comments on the chart test block. One explains that the helper finds the chart card by its title so test queries don't clash with the existing "Task Distribution" progress-bar card.

The checks passed: lint, all 146 tests and the build.

</details>

**Checks, 24 Dec 2026, 16:24:** checks passed

### Review (24 Dec 2026, 16:25)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | yes | sonnet | success |

<details><summary>Findings: code</summary>

- [nit] src/pages/Dashboard.tsx:237 - `const showChart =Boolean(taskDistribution) && hasTasks;` is missing a space after `=`. It will fail a Prettier check if the repo enforces one. Fix: `const showChart = Boolean(...) && hasTasks;`.
- [nit] src/pages/Dashboard.tsx:136-153 - Criterion 3 (the tooltip shows the status label and the count) has no test. The tooltip builds its title from the x-axis category, and nothing checks that it does. A hover test would be hard to write in jsdom, so this is optional. Fix: skip it, or add a test that renders `ChartTooltipContent`.
- [nit] src/pages/Dashboard.tsx:116 - The comment says `ChartContainer` passes `role="img"` and `aria-label` through. That only works because the props are spread onto the container div. I didn't read `chart.tsx` to confirm it does this. The tests do assert the role and name, so they would catch it if it didn't.

I checked the following and found no problems:
- **Criteria 1, 2, 4, 5 and 6:**
  - The new card is full width at the bottom.
  - It has four bars in `DISTRIBUTION_ORDER`.
  - Counts are null-safe through `toCount`.
  - The `role="img"` aria-label lists every status and count.
  - The empty state works.
  - The skeleton gets an extra placeholder card.
- **Criterion 7:** Colours use HSL tokens through CSS variables, with no hex values. They match the meaning of `DISTRIBUTION_BAR_COLORS`: `accent` is the same green as `success`.
- **Label casing:** The spec example writes "In Progress", but `TASK_STATUS_LABELS` uses "In progress". Criterion 2 says to use those labels, and the tests match them.
- **Tests:** They cover the card heading, the aria-label counts, a missing or non-numeric status showing as 0, and both empty states. The existing progress-bar assertions still hold.

VERDICT: pass

</details>
<details><summary>Findings: tests</summary>

#### Criterion coverage

| # | Criterion | Test | Covered |
|---|---|---|---|
| 1 | Full-width "Task Distribution Chart" card below the grid, separate from the progress-bar card | "renders a chart card summarising every status count". It finds the card by title and checks that 4 progressbars remain. | Partly. The heading and the progress-bar card are tested. Placement below the grid is not. |
| 2 | One bar per status, labelled, with height equal to the count; a missing or non-numeric count shows as 0 | "renders a chart card…" checks the 4 axis labels. "shows a missing or non-numeric status as 0" checks the aria-label. | Partly. Labels and counts are covered through the aria-label. No test checks the bars themselves (the count behind each bar or its height). |
| 3 | Hover tooltip shows the status label and count | None | **No** |
| 4 | `role="img"` with an aria-label summary | "renders a chart card…", "shows a missing or non-numeric status as 0" | Yes |
| 5 | Empty state when `totalTasks` is 0 or the distribution is undefined, with no chart | "shows the empty state when there are 0 tasks", "shows the empty state when the distribution is missing" | Yes |
| 6 | Loading and error behaviour unchanged | The existing Dashboard tests still pass (16 of 16). Nothing covers the new skeleton card. | Yes for unchanged behaviour. The skeleton addition is optional per the spec. |
| 7 | Light and dark mode, with no hardcoded hex values | None. The code uses `hsl(var(--…))` tokens and `var(--color-*)`. | No test. A test would be of little value here. |

#### Checks result
`.factory/checks-results.txt` shows lint, vitest and build all passing. Vitest ran 13 files and 146 tests, all passing, and the final line is `checks exit code: 0`. The `.skip`/`xit` search came back empty, and no assertions were removed or weakened. `@/api/dashboardApi` is mocked. The `ResponsiveContainer` mock follows the approach the spec suggested.

#### Findings
- [major] src/pages/__tests__/Dashboard.test.tsx:~208 - Criterion 3 (hover tooltip with status label and count) has no test. A broken `ChartTooltipContent` or formatter would go unnoticed. - Add a test that hovers a bar (`userEvent.hover` on a `.recharts-bar-rectangle` or the chart wrapper) and asserts the tooltip text. If jsdom can't trigger it reliably, render the tooltip content directly, or state the limitation in the test.
- [minor] src/pages/__tests__/Dashboard.test.tsx:~220 - Criterion 2's "one bar per status with height equal to the count" is checked only through the aria-label string, which is built separately from the bar data. A bug in the `<Bar>`/`<Cell>` wiring would still pass. - Assert on the rendered bars, for example four `.recharts-bar-rectangle` elements. The y-axis tick values could also be checked.
- [minor] src/pages/__tests__/Dashboard.test.tsx:~203 - `closest(".rounded-lg")` relies on a CSS class name, which the test rules discourage. - Use a `role="region"` with a label, or `within` on the heading's parent.
- [nit] src/pages/__tests__/Dashboard.test.tsx - No test asserts that the chart card appears after the progress-bar card, or that the loading skeleton shows the new placeholder. Both are optional.
- [nit] src/pages/Dashboard.tsx:~231 - `Boolean(taskDistribution) && hasTasks` has a formatting slip (`=Boolean`). This is not a test issue.

The tests behave as real behaviour tests. They would fail if the chart, aria-label or empty state broke. The tooltip criterion has no test, so I'm marking this as failing under the "criterion with no test" rule.

TESTS: fail

</details>

**Approver** (sonnet): `changes`, risk medium, action `fix`

The Dashboard bar chart matches the spec, and the code reviewer passed it. The tests reviewer reported TESTS: fail because acceptance criterion 3 (the hover tooltip shows the status label and count) has no test. The spec requires a test per criterion, so the builder needs to add one. Risk is medium because the diff is 219 changed lines, which falls in the 200–400 range. Security review was skipped, and the change touches no sensitive paths.

Blocking findings:
- src/pages/__tests__/Dashboard.test.tsx: Criterion 3 (hover tooltip shows the status label and count) has no test. Add a test that hovers a bar and asserts the tooltip text. If jsdom can't trigger the hover reliably, render ChartTooltipContent directly with a sample payload and assert the label and count.


## Round 3

**Build (fix), 24 Dec 2026, 16:27:** done, 2 files, +267/-1 · Add task distribution bar chart to the Dashboard  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

I added the missing test for the one blocking review finding: criterion 3, the tooltip that appears when you hover a bar. All checks now pass (lint, all 147 tests, build).

**The new test** is in `src/pages/__tests__/Dashboard.test.tsx`. It loads the Dashboard with Pending 2, In progress 3, Completed 5 and Cancelled 0, then moves the mouse over the Completed bar. It checks that the tooltip shows "Completed", the "Tasks" row and the count 5. The mouse position is a fixed pixel spot chosen to land on the Completed bar. If the chart's margins or axis width change later, this test may need that spot adjusted.

**One small extra change:** in `src/pages/Dashboard.tsx` I added a missing space in `const showChart = Boolean(...)`. It doesn't change behaviour.

The checks print warnings that were already there and don't fail anything: React Router v7 future-flag notices, an expected "boom" error logged by an existing Users test, and a bundle-size warning from the build.

</details>

**Checks, 24 Dec 2026, 16:28:** checks passed

### Review (24 Dec 2026, 16:29)

Routing: code (sonnet), tests (sonnet); skipped: security (risk medium)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | yes | sonnet | success |

<details><summary>Findings: code</summary>

The diff meets every acceptance criterion in the spec, and I found nothing at 80% confidence or higher. I didn't run the tests; I judged the diff by reading it and the code around it.

- **Chart card:** The "Task Distribution Chart" card sits full-width below the existing grid, and the progress-bar card is untouched.
- **Bars:** The chart has one bar per status in `DISTRIBUTION_ORDER`. Counts go through a null-safe `Number(...)` check, so a missing or non-numeric status shows as 0.
- **Tooltip:** Hovering a bar shows the status label and the count.
- **Accessibility:** The container has `role="img"` and an `aria-label` that lists all four counts.
- **Empty state:** "No tasks to display" shows when `taskDistribution` is missing or `totalTasks` is 0, and no chart renders.
- **Loading:** The skeleton gets a third placeholder card. The existing skeleton test only asserts `length > 0`, so it still passes.
- **Colours:** Bars use HSL tokens through `ChartConfig` and `--color-<status>`, with no hex values. Each status keeps the same colour meaning as `DISTRIBUTION_BAR_COLORS`.
- **Scope:** Only `Dashboard.tsx` and its test file changed. There are no new packages and no hand edits to `chart.tsx`.

I checked two details against the repo:
- The label is "In progress", not "In Progress" as in the spec's example. It comes from `TASK_STATUS_LABELS`, which the spec says to use, and the tests assert the same text.
- The new tests add the `ResponsiveContainer` mock, scope queries to the chart card, and cover the criteria from the spec's test list.

[nit] src/pages/Dashboard.tsx:136 - The tooltip row reads "Tasks <count>". That satisfies "label and count", but the label sits in the tooltip title rather than beside the count. This is acceptable as is.

VERDICT: pass

</details>
<details><summary>Findings: tests</summary>

#### Criterion coverage

| # | Criterion | Test(s) | Covered |
|---|---|---|---|
| 1 | Full-width "Task Distribution Chart" card below the grid, separate from the progress-bar card | "renders a chart card summarising every status count". It finds the card by its title and checks that the 4 progress bars are still there. | Yes. Placement and full width are not asserted. |
| 2 | One bar per status, labelled, with a null-safe count, so all four always appear | "renders a chart card…" checks the 4 axis labels and the counts in the aria-label. "shows a missing or non-numeric status as 0" covers a missing key and the string `"oops"`. | Yes. Bar heights are not asserted directly. The counts are checked only through the aria-label, which is built from the same `chartData`. |
| 3 | Hover tooltip with status label and count | "shows the status label and count in a tooltip on hover" fires `mouseMove` and asserts "Completed", "Tasks" and "5" in the tooltip. | Yes |
| 4 | `role="img"` with a summarising `aria-label` | `getByRole("img", { name: … })` in the first and third tests | Yes |
| 5 | Empty state ("No tasks to display", no chart) when `totalTasks` is 0 or `taskDistribution` is missing | Two tests, one for `totalTasks: 0` and one for an undefined distribution. Both assert the text is present and that there is no `img` role. | Yes |
| 6 | Loading and error behaviour unchanged | The existing Dashboard tests still pass. Nothing new covers the added skeleton card. | Yes. The skeleton placeholder is optional in the spec and has no test. |
| 7 | Light and dark mode, using HSL tokens and no hex values | None. The diff uses `hsl(var(--…))` tokens and has no hex values. | No. This is a visual criterion and jsdom can't check it, so I'm not treating it as a blocker. |

#### Test quality
- The tests assert what a user sees: roles, text and the accessible name. The API is mocked through `@/api/dashboardApi`. No test is skipped or weakened, and the existing assertions are untouched.
- The chart tests would fail if the feature broke. A wrong count, a missing status or a wrong empty-state condition would change the aria-label or the visible text.
- The `recharts` `ResponsiveContainer` mock is the approach the spec allows.

#### Checks
`.factory/checks-results.txt` shows lint clean, 13 test files and 147 tests passed, a successful build, and exit code 0. The `Users.test.tsx` "Error: boom" stderr output comes from a test that expects a failure, so it isn't a problem.

#### Findings
- [nit] `src/pages/__tests__/Dashboard.test.tsx:211-214` - `chartCard` locates the card with `.closest(".rounded-lg")`, which depends on a CSS class from the shadcn Card. A restyle would break it. Suggested fix: give the card an `aria-labelledby` or `data-testid`, or use `closest("section")`.
- [nit] `src/pages/__tests__/Dashboard.test.tsx:262-268` - The tooltip test uses hard-coded pixel coordinates (380, 150) tied to the mocked 600px chart width. It passes now but is brittle if the margins change. Optionally assert that the Cancelled bar shows 0, or keep the test as it is.
- [nit] No test covers the new skeleton placeholder. The spec marks it optional, so this isn't a blocker.
- [nit] `src/pages/Dashboard.tsx:39` - The Completed bar uses `--accent`. The existing progress-bar card most likely uses a success colour for Completed, which would match criterion 7's "same colour meaning" better. This is an implementation point, not a test gap.

No blockers. Every testable criterion has a behavioural test, and the suite passes.

TESTS: pass

</details>

**Approver** (sonnet): `approve`, risk medium, action `human`

Adds a full-width "Task Distribution Chart" bar chart card to Dashboard.tsx. It has four bars with null-safe counts, a tooltip, role="img" with an aria-label, an empty state and a skeleton placeholder. It uses the existing recharts and chart.tsx, with existing data and HSL tokens. Code review passed and tests passed. Lint, tests and build are green, and the only findings are nits. Security review was skipped for this risk level. No backend or API change is needed and no sensitive paths are touched. Risk is medium only because the change is 268 lines.


## Round 4

**Build (fix), 24 Dec 2026, 16:36:** done, 2 files, +270/-1 · Add task distribution bar chart to the Dashboard  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The fix request didn't say which test issues were found. I couldn't see the PR's CI results or run the Playwright smoke tests here: both `gh` and `playwright` needed approval. Before my change, `bash scripts/checks.sh` already passed locally (lint, typecheck, 147 tests, build). So I can't confirm I fixed the problem that was reported.

What I changed is the weakest test I found:

- **Tooltip test:** it moved the mouse to a fixed pixel position (x=380) and relied on recharts' internal layout to land on the "Completed" bar. That breaks if the chart margins or axis widths change. It now reads the position of the "Completed" x-axis label from the rendered chart and hovers there. It still checks that the tooltip shows "Completed", "Tasks" and 5.
- **Finding the chart card:** the tests found the card through its `.rounded-lg` CSS class. The card is now a labelled region (`role="region"` with `aria-labelledby` pointing at the "Task Distribution Chart" title), and the tests look it up by that name. This also helps screen-reader users and doesn't change how the page looks.

I also re-checked the chart code. The status colours match the existing tokens in `src/index.css`, and `main` hasn't moved since the branch was created.

`bash scripts/checks.sh` passes after the change: lint, typecheck, 13 test files / 147 tests, and the build. The "Error: boom" in the test output comes from an existing Users test that deliberately makes the API fail; it isn't related to this change.

If CI is still failing, please paste the failing job's log so the next run can target it.

</details>

**Checks, 24 Dec 2026, 16:37:** checks passed

### Review (24 Dec 2026, 16:39)

Routing: code (sonnet), tests (sonnet); skipped: security (risk medium)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | yes | sonnet | success |

<details><summary>Findings: code</summary>

I found no blockers. The diff meets all seven acceptance criteria, and I found only one minor and one nit.

Checked against the spec:
- **Criterion 1:** A new full-width "Task Distribution Chart" card sits after the existing grid. The existing progress-bar card is untouched.
- **Criterion 2:** `chartData` is built from `DISTRIBUTION_ORDER` with `TASK_STATUS_LABELS`. `toCount` turns a missing or non-numeric count into 0, so all four bars always appear.
- **Criterion 3:** The tooltip shows the status label as its title and "Tasks <count>" below it. A test covers this.
- **Criterion 4:** `ChartContainer` gets `role="img"` and an `aria-label` that lists every count. The card is also a labelled region.
- **Criterion 5:** `showChart` is true only when `taskDistribution` exists and `totalTasks` is above 0. Otherwise the card shows "No tasks to display" and no chart. Both cases are tested.
- **Criterion 6:** Loading and error handling are unchanged. A third skeleton card was added, which the spec allows.
- **Criterion 7:** Bar colours use HSL tokens and match the colours in `DISTRIBUTION_BAR_COLORS`. There are no hex values.

Tests cover the heading, the aria-label counts, missing and non-numeric counts to 0, both empty cases, and the tooltip. No new packages were added and `chart.tsx` was not edited.

- [minor] src/pages/__tests__/Dashboard.test.tsx:262 - The tooltip test depends on recharts internals. It reads the `x` attribute of an axis tick and looks for `.recharts-wrapper` and `.recharts-tooltip-wrapper`, which may break on a recharts upgrade or be flaky in jsdom. This is the only test that does it. I did not run the suite. Keep the test only if it passes reliably; otherwise assert on the `ChartTooltipContent` output some other way.
- [nit] src/pages/Dashboard.tsx:110 - `Card role="region"` combined with `aria-labelledby` is fine. The card title is a div, not a heading, so the "chart card heading" is not a real heading, though `CardTitle` is the repo's usual pattern. No change needed.

The code comments and the spec example say "In Progress" while the test and `TASK_STATUS_LABELS` use "In progress". The tests follow the constant, which is correct.

VERDICT: pass

</details>
<details><summary>Findings: tests</summary>

#### Criterion coverage

| # | Criterion | Test | Covered |
|---|---|---|---|
| 1 | Full-width "Task Distribution Chart" card below the grid, distinct from the progress-bar card | "renders a chart card summarising every status count". It finds the card by `region` name and checks that 4 `progressbar` elements remain. | Yes. Full width and position aren't asserted, which is acceptable. |
| 2 | One bar per status, with labels and counts, and missing or non-numeric values shown as 0 | "renders a chart card…" checks the four axis labels. "shows a missing or non-numeric status as 0" checks the aria-label with a missing key and `"oops"`. | Partly. Labels and counts are covered through the aria-label and axis text. No test reads actual bar heights or the number of bars (`.recharts-bar-rectangle`). |
| 3 | Hover tooltip shows the status label and the count | "shows the status label and count in a tooltip on hover" | Yes. It asserts "Completed", "Tasks" and "5" in the tooltip. It relies on recharts DOM classes and the tick's `x` attribute, so it is somewhat brittle. It passed. |
| 4 | `role="img"` with an `aria-label` summary | The aria-label is checked through `getByRole("img", { name })` in two tests. | Yes |
| 5 | Empty state for `totalTasks` 0 or `taskDistribution` missing | "shows the empty state when there are 0 tasks" and "…when the distribution is missing". Both also assert there is no `img`. | Yes |
| 6 | Loading and error behaviour unchanged | The existing loading and error tests still pass. The new skeleton reuses `data-testid="skeleton"`. | Yes, through the existing tests |
| 7 | Light and dark mode, using tokens and no hex values | None. | No test. The implementation uses `hsl(var(--…))` tokens and `var(--color-…)`, and jsdom can't verify theming. I'm not treating this as a blocker. |

#### Test quality
- The tests query by role, text and `within(card)`, so they use user-facing behaviour. The only internals are `.recharts-wrapper` and `.recharts-tooltip-wrapper`, which the tooltip test needs.
- `@/api/dashboardApi` is mocked, so no test calls the backend.
- The `recharts` `ResponsiveContainer` mock gives the chart a fixed size, as the spec suggests.
- I found no `.skip`, no removed assertions and no snapshot-only tests. The diff only adds to the existing Dashboard tests.
- A broken feature would make these tests fail. The aria-label counts and the empty-state tests would catch wrong data, and the tooltip test would catch a missing tooltip.

#### Checks
Lint, tests and build all ran. 13 test files and 147 tests passed, including 17 in `Dashboard.test.tsx`. The recorded exit code is 0.

#### Findings
- [minor] `src/pages/__tests__/Dashboard.test.tsx:234` - The test only asserts axis labels, not that four bars render or how tall they are, so criterion 2's "bar height = count" is only covered through the aria-label. Suggested fix: assert `chart.querySelectorAll(".recharts-bar-rectangle")` has length 4, or check each bar's `height` attribute.
- [nit] `src/pages/__tests__/Dashboard.test.tsx:256` - The tooltip test depends on recharts class names and the tick's `x` position, so a recharts upgrade could break it. Suggested fix: none needed now.
- [nit] `src/pages/__tests__/Dashboard.test.tsx` - The "missing or non-numeric" test omits `in-progress` and sets `cancelled` to `"oops"`. A `null` value isn't covered. Suggested fix: optional.

TESTS: pass

</details>

**Approver** (sonnet): `approve`, risk medium, action `human`

The Dashboard now has a full-width "Task Distribution Chart" card. It shows one bar per status, a hover tooltip, a role="img" aria-label with the counts, and a "No tasks to display" empty state. Colours use HSL tokens. The diff meets all 7 acceptance criteria. Code review passed and tests passed (147 tests, lint and build clean). The only findings are one minor and a few nits, all about the tooltip test relying on recharts internals and bar counts not being asserted. The change touches only Dashboard.tsx and its test, uses no new packages and no new API fields, and touches no sensitive paths. Risk is medium because it changes 271 lines, which falls in the 200-400 range. The meta file says "round 4 of 3", but that doesn't change the decision.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 24 Dec 2026, 16:12 | intake | claude-sonnet-5-5 | 5 | 14 s | $0.05 |
| 24 Dec 2026, 16:15 | build (new) | claude-opus-5-5 | 28 | 1 min 38 s | $0.57 |
| 24 Dec 2026, 16:17 | reviewer: code | claude-sonnet-5-5 | 7 | 15 s | $0.06 |
| 24 Dec 2026, 16:17 | approver | claude-sonnet-5-5 | 7 | 6 s | $0.02 |
| 24 Dec 2026, 16:22 | build (fix) | claude-opus-5-5 | 20 | 1 min 7 s | $0.32 |
| 24 Dec 2026, 16:25 | reviewer: code | claude-sonnet-5-5 | 5 | 11 s | $0.05 |
| 24 Dec 2026, 16:25 | reviewer: tests | claude-sonnet-5-5 | 4 | 13 s | $0.07 |
| 24 Dec 2026, 16:25 | approver | claude-sonnet-5-5 | 7 | 5 s | $0.03 |
| 24 Dec 2026, 16:27 | build (fix) | claude-opus-5-5 | 12 | 55 s | $0.25 |
| 24 Dec 2026, 16:29 | reviewer: code | claude-sonnet-5-5 | 6 | 12 s | $0.06 |
| 24 Dec 2026, 16:29 | reviewer: tests | claude-sonnet-5-5 | 4 | 14 s | $0.07 |
| 24 Dec 2026, 16:29 | approver | claude-sonnet-5-5 | 8 | 6 s | $0.05 |
| 24 Dec 2026, 16:36 | build (fix) | claude-opus-5-5 | 30 | 2 min 28 s | $0.60 |
| 24 Dec 2026, 16:39 | reviewer: code | claude-sonnet-5-5 | 6 | 12 s | $0.06 |
| 24 Dec 2026, 16:39 | reviewer: tests | claude-sonnet-5-5 | 4 | 13 s | $0.07 |
| 24 Dec 2026, 16:39 | approver | claude-sonnet-5-5 | 8 | 6 s | $0.05 |
| **Total** | 16 runs | | 161 | 8 min 15 s | **$2.38** |

<!-- factory-report-summary {"issue": 65, "folder": "issue-65-2026-12-24", "title": "Dashboard Bar Chart Implementation", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/65", "pr": 66, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/66", "outcome": "Merged", "risk": "medium", "rounds": 4, "started": "2026-12-24T13:12:45+00:00", "finished": "2026-12-24T13:39:00+00:00", "cost": 2.3783, "has_report": true} -->
