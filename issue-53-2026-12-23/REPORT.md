# #53: Total Tasks Count Update

[Issue #53](https://github.com/yasirpucit/task-manager-frontend/issues/53) · [PR #55](https://github.com/yasirpucit/task-manager-frontend/pull/55)

| | |
|---|---|
| Outcome | Merged |
| Risk | low |
| Review rounds | 2 |
| Started | 23 Dec 2026, 11:03 (Asia/Qatar) |
| Finished | 23 Dec 2026, 11:21 (Asia/Qatar) |
| Total time | 17 min 28 s |
| Cost | $1.14, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 23 Dec 2026, 11:03 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51282133113) |
| 23 Dec 2026, 11:05 | build (new) | – | done, 4 files, +49/-46 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51282265258) |
| 23 Dec 2026, 11:06 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51282606456) |
| 23 Dec 2026, 11:07 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51282606456) |
| 23 Dec 2026, 11:13 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51283870837) |
| 23 Dec 2026, 11:14 | build (new) | – | done, 2 files, +10/-4 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51283991401) |
| 23 Dec 2026, 11:15 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51284245653) |
| 23 Dec 2026, 11:16 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51284245653) |
| 23 Dec 2026, 11:19 | build (fix) | 1 | done, 3 files, +19/-6 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51284776670) |
| 23 Dec 2026, 11:20 | gate | 2 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51285061741) |
| 23 Dec 2026, 11:21 | review | 2 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51285061741) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 23 Dec 2026, 11:03 | ready | low | 0 | no |
| 23 Dec 2026, 11:13 | ready | low | 0 | no |

**Reason (ready):** The goal and acceptance criteria are clear and testable. The change is confined to Tasks.tsx and dataTable.tsx. It follows existing patterns, adds no packages, and is well under 200 lines. The earlier spec used muted colors, which contradicts the ticket's explicit color criterion. This version fixes that by using `bg-purple-100`, which is the class the Dashboard Completion Rate icon uses.

<details><summary>Final spec (23 Dec 2026, 11:13)</summary>

#### Goal
On the Tasks page, show the overall task count as a small "Total: {count}" badge to the right of the "Tasks" heading, and remove the count from the table footer.

#### Acceptance criteria
1. After tasks load, a badge reading `Total: {pagination.total}` (e.g. "Total: 12") appears beside the "Tasks" h1, on the same line.
2. The count is the overall total from the API pagination, not the number of rows on the current page.
3. The badge is a small pill: `text-xs font-medium rounded-full px-2.5 py-0.5`. Its background is `bg-purple-100 dark:bg-purple-500/20`, which is the same background the Dashboard Completion Rate icon uses (rgb(243 232 255)). Use a readable text color that matches, e.g. `text-purple-700 dark:text-purple-300`. The badge must not look as large as the h1.
4. The table footer no longer shows any total count. "Rows per page" and the page buttons are unchanged.
5. The badge is not shown while loading, on a failed load, or when there are no tasks. This matches the current behavior, where the count is hidden in those states.
6. The h1's accessible name stays "Tasks". The badge is a sibling of the h1, not inside it.
7. Users and other DataTable consumers are unaffected. They never passed `total`.

#### Plan
- `src/pages/Tasks.tsx`:
  - Wrap the h1 in `<div className="flex items-center gap-3">` with a `<span>` badge next to it.
  - Render the badge only when `!tasksLoading && tasks.length > 0` and `pagination.total` is a number.
  - Remove `total` and `totalLabel` from the `DataTable` pagination prop.
- `src/components/common/dataTable.tsx`:
  - Grep first to confirm only Tasks passes `total` and `totalLabel`.
  - Remove the optional `total` and `totalLabel` fields from the pagination type, and remove the footer count rendering.
  - Check the footer flex/justify classes so "Rows per page" is still positioned sensibly.

#### Tests to add or update
- `src/pages/__tests__/Tasks.test.tsx`:
  - Replace the "total task count in the table footer" block with badge tests.
  - After load, "Total: 12" is shown with `total: 12` across two pages, and it is not inside the footer.
  - The badge has the `bg-purple-100` class.
  - The h1 still has the accessible name "Tasks".
  - No badge is shown on the empty state or while loading.
  - The footer has no "Total" text.
- `src/components/common/__tests__/DataTable.test.tsx`: remove the two total tests, and replace them with one asserting that no total text is rendered.

#### Out of scope
- Counts on the Users page or other pages.
- Changes to pagination behavior or page size.
- Any API changes.

</details>

## Round 1

**Build (new), 23 Dec 2026, 11:05:** done, 4 files, +49/-46 · Show total task count as a badge beside the Tasks heading  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The total task count now shows as a small "Total: {count}" badge next to the "Tasks" heading, and I removed it from the table footer. `bash scripts/checks.sh` passed: lint, all 123 tests and the build.

**What changed**
- **`src/pages/Tasks.tsx`:** the heading and the new badge sit side by side on the same line. The badge is a small, rounded, muted-colour pill (`text-xs font-medium rounded-full bg-muted text-muted-foreground px-2.5 py-0.5`), so it reads clearly without competing with the heading. The number is the overall total from the API, not the rows on the current page. The badge is outside the heading, so screen readers still announce the heading as just "Tasks". I also stopped passing the count to the table.
- **When the badge is hidden:** while tasks are loading, when loading fails, and when there are no tasks. This matches how the footer count behaved before.
- **`src/components/common/dataTable.tsx`:** removed the optional `total`/`totalLabel` settings and the footer text that displayed them. Only the Tasks page used them; I searched the code to confirm. "Rows per page" and the page buttons are unchanged, and the Users page is unaffected.

**Tests**
- **`Tasks.test.tsx`:** I replaced the old footer-count tests. The new ones check that:
  - "Total: 12" appears for 12 tasks spread over two pages, with the small muted pill styling.
  - The badge sits beside the heading, not inside it or in the footer.
  - The footer has no "Total" text.
  - The heading is still announced as "Tasks".
  - The badge doesn't appear while loading, with no tasks, or after a failed load.
- **`DataTable.test.tsx`:** I swapped the two old total tests for one that checks the footer shows no total.

</details>

**Build (new), 23 Dec 2026, 11:14:** done, 2 files, +10/-4 · Use purple background for the Tasks total badge  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The "Total: {count}" badge on the Tasks page now uses the purple background from the Dashboard Completion Rate icon instead of the grey "muted" background. All checks pass (lint, 123 tests, build).

Most of this ticket was already done by an earlier merged PR (#54): the badge already sits beside the "Tasks" heading and the count is already gone from the table footer. That PR used the wrong color, so this change only fixes the color.

**What changed**
- `src/pages/Tasks.tsx`: the badge now uses `bg-purple-100` (rgb(243 232 255), the color the ticket asked for) with `text-purple-700`. In dark mode it uses `bg-purple-500/20` and `text-purple-300`, matching the Dashboard. Size and weight are unchanged: a small pill with `text-xs font-medium`, much smaller than the heading.
- `src/pages/__tests__/Tasks.test.tsx`: the badge test now checks for the purple and dark-mode classes, the pill sizing, and that the grey background is gone. The existing tests still cover the rest: the count is the overall total from the API, the heading is still read as "Tasks", the badge is hidden while loading, on a failed load and with no tasks, and the footer shows no total.

`dataTable.tsx` and its tests already met the spec, so I didn't touch them.

</details>

**Checks, 23 Dec 2026, 11:06:** checks passed

**Checks, 23 Dec 2026, 11:15:** checks passed

### Review, attempt 1 (23 Dec 2026, 11:07)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

I found no blockers. The diff meets every acceptance criterion in the spec.

- **Badge:** `Tasks.tsx` shows `Total: {pagination.total}` as a muted pill in a flex row beside the h1. It is a sibling of the h1, so the heading's accessible name stays "Tasks".
- **Hidden states:** the badge only renders when `!tasksLoading && tasks.length > 0` and `pagination.total` is a number. That covers loading, a failed load and the empty list.
- **Footer:** the `total` and `totalLabel` props and their rendering are gone from `dataTable.tsx`. "Rows per page" and the page buttons are unchanged. A grep for `totalLabel` across `src` finds nothing left, so no other consumer used the props.
- **Tests:** they cover the badge's styling and placement, the h1 name, no total in the footer, and the loading, empty and error states. The two DataTable total tests are replaced by one.

- [nit] src/pages/Tasks.tsx:243 - `pagination.total` is initialised to 0 (line 58), so the `typeof ... === "number"` check will almost never be false. The `tasks.length > 0` condition already does the work. Dropping the check would be harmless, but it matches the spec as written.
- [nit] src/pages/Tasks.tsx:243 - The badge disappears briefly on each page change, because `tasksLoading` is true during the refetch. This matches the spec's "hide while loading" rule, so I'm noting it only as a possible flicker.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk medium, action `human`

The Tasks page now shows a "Total: N" pill beside the h1, and the footer count is gone. The code reviewer found no blockers and passed it. The change also meets the spec's hidden-state, h1 accessible-name and other-consumer criteria. It adds no new API fields or packages. The diff touches the shared DataTable component (removing the optional total props), so I rated risk medium instead of low. A grep found no other consumers of those props. Security and test reviewers were skipped for the low-risk routing. The tests were updated in the diff, but I didn't run them. The two nits (a redundant typeof check, and the badge flickering on page change) are non-blocking.

### Review, attempt 2 (23 Dec 2026, 11:16)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

Footer removal is already in place (no `totalLabel` remains).

The diff matches the spec. The badge classes are exactly the ones the Dashboard uses (`bg-purple-100 dark:bg-purple-500/20`), with matching text colors. The test asserts the new classes and that the badge is a sibling of the h1. The `not.toHaveClass("bg-muted", "text-3xl")` assertion is a bit loose, but it's harmless.

One note: this diff only covers the color change. The badge placement, the footer removal and the other tests were already in the base, so I didn't re-check them against criteria 1, 2 and 4–7.

[nit] src/pages/__tests__/Tasks.test.tsx:276 - `not.toHaveClass("bg-muted", "text-3xl")` passes if the badge lacks either class, so it doesn't prove both are absent - split it into two assertions, or drop it, since the positive class checks already cover this.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

Small change (14 lines) in Tasks.tsx and its test. It switches the "Total: N" badge to bg-purple-100 dark:bg-purple-500/20 with matching text colors, the same background the Dashboard Completion Rate icon uses. The code reviewer passed it. Its only note is a loose test assertion, which is a nit. The security and tests reviewers were skipped for low risk. The badge placement and footer removal were already in the base. I didn't re-check them, and the diff doesn't touch them. No API, package or sensitive-path changes.


## Round 2

**Build (fix), 23 Dec 2026, 11:19:** done, 3 files, +19/-6 · Comment the Tasks total badge and DataTable footer  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

As requested in the review, I added code comments to the code written for this ticket. Only comments changed. The behaviour, the class names and the tests are the same as before.

- `src/pages/Tasks.tsx`:
  - The comment on `showTotal` says the count is the overall `pagination.total`, not the number of rows on the current page. It also says the badge is hidden while loading, after a failed load and when there are no tasks.
  - A JSX comment explains that the badge sits next to the h1 rather than inside it, so the heading is still read as "Tasks".
  - A JSX comment notes that `bg-purple-100` is the same background as the Dashboard Completion Rate icon (rgb(243 232 255)).
- `src/components/common/dataTable.tsx`: the comment on the pagination prop says the table footer deliberately shows no total count, and that pages which want one (like Tasks) show it beside their own heading.

`bash scripts/checks.sh` passed: lint, all 123 tests in 11 files, and the build.

</details>

**Checks, 23 Dec 2026, 11:20:** checks passed

### Review (23 Dec 2026, 11:21)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

The diff meets all seven acceptance criteria in the spec, and I found no defects. I checked the diff and grepped for leftover `total`/`totalLabel` references. I didn't run the tests.

- **Badge (criteria 1–3, 6):** `Tasks.tsx` renders `Total: {pagination.total}` as a sibling of the h1 in a `flex items-center gap-3` row. It uses `bg-purple-100 dark:bg-purple-500/20`, `text-purple-700 dark:text-purple-300`, and `text-xs font-medium rounded-full px-2.5 py-0.5`.
- **Count source (criterion 2):** it reads the API's `pagination.total`, not the row count.
- **Hidden states (criterion 5):** the badge shows only when `!tasksLoading && tasks.length > 0 && typeof pagination.total === "number"`.
- **Footer (criteria 4, 7):** a grep of `Tasks.tsx`, `dataTable.tsx` and their tests finds no `total` or `totalLabel` left in `dataTable.tsx`. `DataTable.test.tsx` has the test asserting that no total count renders in the footer. Other `DataTable` consumers are unaffected.
- **Tests:** the Tasks test now asserts the purple classes and `px-2.5 py-0.5`, and that the badge sits outside the h1.

- [nit] src/pages/Tasks.tsx:252 - The new JSX comments restate what the code shows, for example the badge comment and the "not inside it" comment. They're harmless but add noise. Consider trimming them.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

The Tasks page now shows a small purple "Total: {pagination.total}" pill beside the h1. It uses bg-purple-100 and the dark variant, as the spec says. The footer count is gone from DataTable. The code reviewer passed it with one nit about noisy comments. The tests and security reviewers were skipped for low risk. It touches 3 files and 25 lines, with no new packages, API changes or sensitive paths. The tests were updated for the new classes. I didn't run them.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 23 Dec 2026, 11:03 | intake | claude-sonnet-5-5 | 6 | 14 s | $0.08 |
| 23 Dec 2026, 11:05 | build (new) | claude-opus-5-5 | 21 | 58 s | $0.47 |
| 23 Dec 2026, 11:07 | reviewer: code | claude-sonnet-5-5 | 5 | 8 s | $0.06 |
| 23 Dec 2026, 11:07 | approver | claude-sonnet-5-5 | 7 | 5 s | $0.05 |
| 23 Dec 2026, 11:13 | intake | claude-sonnet-5-5 | 4 | 10 s | $0.03 |
| 23 Dec 2026, 11:14 | build (new) | claude-opus-5-5 | 9 | 41 s | $0.21 |
| 23 Dec 2026, 11:16 | reviewer: code | claude-sonnet-5-5 | 4 | 5 s | $0.02 |
| 23 Dec 2026, 11:16 | approver | claude-sonnet-5-5 | 8 | 5 s | $0.02 |
| 23 Dec 2026, 11:19 | build (fix) | claude-opus-5-5 | 10 | 37 s | $0.15 |
| 23 Dec 2026, 11:21 | reviewer: code | claude-sonnet-5-5 | 4 | 7 s | $0.03 |
| 23 Dec 2026, 11:21 | approver | claude-sonnet-5-5 | 8 | 5 s | $0.03 |
| **Total** | 11 runs | | 86 | 3 min 14 s | **$1.14** |

<!-- factory-report-summary {"issue": 53, "folder": "issue-53-2026-12-23", "title": "Total Tasks Count Update", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/53", "pr": 55, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/55", "outcome": "Merged", "risk": "low", "rounds": 2, "started": "2026-12-23T08:03:38+00:00", "finished": "2026-12-23T08:21:06+00:00", "cost": 1.1416, "has_report": true} -->
