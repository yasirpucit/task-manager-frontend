# #50: Total Task Count Updation

[Issue #50](https://github.com/yasirpucit/task-manager-frontend/issues/50) · [PR #51](https://github.com/yasirpucit/task-manager-frontend/pull/51)

| | |
|---|---|
| Outcome | Merged |
| Risk | medium |
| Review rounds | 1 |
| Started | 23 Dec 2026, 09:36 (Asia/Qatar) |
| Finished | 23 Dec 2026, 09:51 (Asia/Qatar) |
| Total time | 15 min 22 s |
| Cost | $1.23, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 23 Dec 2026, 09:36 | intake | – | ready (risk medium) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51267322565) |
| 23 Dec 2026, 09:38 | build (new) | – | done, 4 files, +106/-51 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51267450679) |
| 23 Dec 2026, 09:39 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51267763686) |
| 23 Dec 2026, 09:41 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51267763686) |
| 23 Dec 2026, 09:45 | intake | – | needs_human: 4 questions | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51268938642) |
| 23 Dec 2026, 09:49 | intake | – | ready (risk medium) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51269501369) |
| 23 Dec 2026, 09:51 | build (new) | – | done, 4 files, +83/-104 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51269629947) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 23 Dec 2026, 09:36 | ready | medium | 0 | no |
| 23 Dec 2026, 09:45 | needs_human | low | 4 | no |
| 23 Dec 2026, 09:49 | ready | medium | 0 | no |

**Questions asked:**

- 23 Dec 2026, 09:45: Is the current footer text "Total Tasks: N" what you wanted, or do you still want a colored badge/pill next to the "Tasks" heading (close this ticket if the footer is fine)?
- 23 Dec 2026, 09:45: If you want a badge, which color should it use? Options: primary (brand), muted (gray) or success (green).
- 23 Dec 2026, 09:45: Should the badge show only the number (e.g. "12") or a label like "12 tasks"?
- 23 Dec 2026, 09:45: Should the footer "Total Tasks: N" text stay as well, or be removed once the badge is added?

**Reason (ready):** The reporter answered the open questions. They want a colored badge next to the "Tasks" heading with the text "Total: {count}", and they want the footer total removed. Risk is medium because the change reverts the shared DataTable (also used by Users). The badge color wasn't specified, so the spec uses the primary brand token.

<details><summary>Final spec (23 Dec 2026, 09:49)</summary>

**Goal**: On the Tasks page, show the total task count as a colored badge reading "Total: N" next to the "Tasks" heading, and remove the total from the table footer.

**Acceptance criteria**
1. A badge with the text "Total: N" is shown next to the "Tasks" h1. N is `pagination.total` from the API (the overall total, not the rows on the current page). The badge has a colored background and rounded pill or box styling.
2. The h1's accessible name is exactly "Tasks". The badge is a sibling element placed beside the h1, not inside it.
3. With 12 tasks over 2 pages and a page size of 10, the badge shows "Total: 12".
4. The badge is not shown until the first tasks fetch has completed. It shows "Total: 0" for an empty list only if that is simple. Otherwise, hide it when there are no tasks. The builder picks one and the test asserts that choice. Preferred choice: hide it while loading and show it once loaded, including "Total: 0".
5. The table footer no longer shows any total text. The "Total Tasks: N" text is gone from the Tasks page.
6. The DataTable `pagination` prop no longer has `total` or `totalLabel`. The footer layout goes back to "Rows per page" on the left and the page buttons on the right. The Users table is unchanged.

**Plan**
- `src/components/common/dataTable.tsx`: remove the optional `total` and `totalLabel` from the `pagination` prop type, and remove the total `<span>` in the footer. Keep the "Rows per page" group and the page buttons as they are.
- `src/pages/Tasks.tsx`:
  - Remove `total` and `totalLabel` from the DataTable `pagination` prop.
  - In the header, put the h1 and the badge in a `flex items-center gap-3` row. Use a `<span>` with classes such as `inline-flex items-center rounded-full bg-primary/10 text-primary px-3 py-1 text-sm font-semibold`, using the existing HSL tokens and `cn()` if needed.
  - Badge text: `` `Total: ${pagination.total ?? 0}` ``.
  - Render the badge only once the initial load is done (see criterion 4).
  - Keep the subtitle paragraph below the heading row.
  - Don't use hardcoded colors.

**Tests to add or update**
- `src/pages/__tests__/Tasks.test.tsx`: replace the "total task count in the table footer" describe block.
  - The heading has the name "Tasks".
  - `findByText("Total: 12")` appears when the API returns total 12 over 2 pages. The count is the overall total, not the row count.
  - The badge is outside the h1.
  - No "Total Tasks" text is in the footer.
  - The empty and loading behavior matches the choice in criterion 4.
- `src/components/common/__tests__/DataTable.test.tsx`: remove the tests "shows the total on the left of the footer when total is passed" and "does not show a total when total is not passed", or replace them with one test that no total text is rendered. Remove `total` and `totalLabel` from the test helper if they are used there.
- Check that `src/pages/__tests__/Users.test.tsx` still passes.

**Out of scope**
- A total badge on the Users page.
- Any change to the dashboard or the API.
- Other restyling of the pagination or the header.
- Configurable badge colors.

</details>

## Round 1

**Build (new), 23 Dec 2026, 09:38:** done, 4 files, +106/-51 · Move total task count from heading to table footer  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The Tasks heading now reads just "Tasks". The total ("Total Tasks: N") shows in the table footer instead, on the same row as "Rows per page" and the page buttons. All checks pass: lint, 123 tests and the build.

**What changed**
- **Shared table (`src/components/common/dataTable.tsx`):** I added two optional settings to the table's pagination: `total` and `totalLabel`. When `total` is passed, the footer shows "{label}: {total}" on the left, next to "Rows per page". The page buttons stay on the right. If `total` isn't passed, nothing changes.
- **Tasks page (`src/pages/Tasks.tsx`):** I removed the "(N)" from the heading. The page now passes `total: pagination.total ?? 0` and `totalLabel: "Total Tasks"`. That number is the overall total from the API, not the number of rows on the current page.
- **Users page:** unchanged. It doesn't pass `total`, so no count appears there.
- **Visibility:** the count shows only when the pagination footer does, so it's hidden while loading and when there are no tasks.

**Tests**
- **`src/pages/__tests__/Tasks.test.tsx`:** I replaced the tests for the count in the heading with new ones:
  - The heading's accessible name is exactly "Tasks".
  - With 12 tasks over 2 pages, "Total Tasks: 12" appears in the same footer row as "Rows per page" and the page buttons.
  - The count is hidden when there are no tasks and while loading.
- **`src/components/common/__tests__/DataTable.test.tsx`:** two new tests check that the total shows on the left of the footer when `total` is passed, and doesn't show when it isn't.
- The Users page tests still pass.

</details>

**Checks, 23 Dec 2026, 09:39:** checks passed

### Review (23 Dec 2026, 09:41)

Routing: code (sonnet), tests (sonnet); skipped: security (risk medium)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | yes | sonnet | success |

<details><summary>Findings: code</summary>

The diff meets all five acceptance criteria in the spec. I found no defects.

- **Criterion 1:** The h1 in `src/pages/Tasks.tsx` is now plain "Tasks", with the count span removed.
- **Criteria 2 and 3:** The count is passed as `total: pagination.total ?? 0` with the label "Total Tasks". `src/components/common/dataTable.tsx` renders it in the left group beside "Rows per page", so a total of 12 shows as "Total Tasks: 12". The Tasks test covers this case.
- **Criterion 4:** The count sits inside the existing `pagination && data.length > 0 && !loading` block, so it is hidden while loading and when the list is empty. Tests cover both.
- **Criterion 5:** `total` and `totalLabel` are optional. The Users table doesn't pass them, so it shows no total. A DataTable test checks that nothing renders when `total` is omitted. I did not run the test suite, including `Users.test.tsx`.

Everything else follows the repo's conventions. There are no new API calls, no scope creep, and no accessibility problems.

[nit] src/components/common/__tests__/DataTable.test.tsx:28 - The footer-position check goes through `parentElement.parentElement` from the previous-page button, which breaks if the footer markup changes. A `data-testid` on the footer, or a `within(...)` query on a labelled region, would be sturdier. The Tasks test uses the same pattern at `Tasks.test.tsx:178`. This is optional.

VERDICT: pass

</details>
<details><summary>Findings: tests</summary>

**Criteria to tests**

| Criterion | Test | Covered |
|---|---|---|
| 1. h1 name is exactly "Tasks" | Tasks.test: "keeps the heading as just 'Tasks' with no count" | yes |
| 2. Footer shows "Total Tasks: N" (the API total) on the same row as Rows per page and the page buttons | Tasks.test: "shows the overall total next to the pagination, not the rows on the current page"; DataTable.test: "shows the total on the left of the footer when total is passed" | yes |
| 3. 12 tasks over 2 pages gives "Total Tasks: 12" | Same Tasks.test as criterion 2 | yes, with a caveat (see below) |
| 4. Count hidden while loading and when empty | Tasks.test: "does not show the count when there are no tasks"; "does not show the count while loading" | yes |
| 5. Users table unchanged, no total | DataTable.test: "does not show a total when total is not passed"; Users.test passes unchanged | yes |

**Quality**
- The tests check what the user sees: `findByText`, `getByRole` and `within`. The API is mocked. I found no `.skip`, no weakened assertions and no snapshot-only tests.
- The old "(N)" heading tests were replaced, not deleted. The new tests cover the same ground.

**Findings**
- [nit] src/pages/__tests__/Tasks.test.tsx:~178 – The footer is found with `getByRole("button", {name: "<"}).parentElement?.parentElement`. This depends on the DOM nesting. Give the footer a `data-testid` or a landmark role, or use `within` on a closer container.
- [nit] src/components/common/__tests__/DataTable.test.tsx:28 – This test also relies on `parentElement.parentElement` and `firstElementChild`. A layout refactor would break it even if the behaviour were still correct.
- [nit] src/pages/__tests__/Tasks.test.tsx:~198 – The heading test asserts the CSS classes `text-3xl`, `font-bold` and `text-foreground`. The project rules discourage class-name assertions. This one is carried over from the old test and is harmless.
- [nit] The test for criterion 3 uses a mock with total 12 over 2 pages. I could not see its page size in the diff, so I could not confirm it is 10. The assertions don't depend on it.

**Checks:** The exit code is 0. All 11 test files and 123 tests passed. Lint and build were clean.

TESTS: pass

</details>

**Approver** (sonnet): `approve`, risk medium, action `human`

The Tasks heading is now plain "Tasks". The DataTable footer shows "Total Tasks: N" through new optional `total` and `totalLabel` props. The footer follows the existing visibility rules, so the count is hidden while loading and when the list is empty. Users doesn't pass the props, so its table is unchanged. The code reviewer passed it, and the tests reviewer passed it with 123 tests, lint and build clean. Only nits remain, mainly DOM-nesting-dependent test selectors. There are no API changes, no new packages and no sensitive paths. Risk is medium because the shared DataTable component changed.


## Builds after the last review

**Build (new), 23 Dec 2026, 09:51:** done, 4 files, +83/-104 · Show total task count as a badge next to the Tasks heading  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The Tasks page now shows the total task count in a colored pill reading "Total: N" next to the "Tasks" heading. The "Total Tasks: N" text is gone from the table footer. `bash scripts/checks.sh` passes: lint, all 123 tests and the build.

**Changes**
- **`src/pages/Tasks.tsx`:** the "Tasks" heading and the badge now sit side by side in one row. The badge sits next to the heading, not inside it, so the heading's accessible name is still exactly "Tasks". The badge uses the existing primary color tokens (`bg-primary/10 text-primary`, rounded pill) with no hardcoded colors. N is the overall total the API returns, not the number of rows on the current page. The subtitle stays below the heading row, and the table no longer gets a total.
- **When the badge appears:** I went with the spec's preferred option. The badge is hidden until the first task list load succeeds, then shows, including "Total: 0" for an empty list. After that it stays visible while you change pages, so it doesn't flicker. If the first load fails, the badge stays hidden.
- **`src/components/common/dataTable.tsx`:** the shared table no longer accepts a total, and its footer is back to "Rows per page" on the left and the page buttons on the right. The file is identical to how it was before the footer total was added, so the Users table is unchanged.

**Tests**
- **`Tasks.test.tsx`:** I replaced the old footer-total tests with five badge tests:
  - 12 tasks over 2 pages shows "Total: 12" with the badge styling.
  - The heading reads exactly "Tasks" and the badge sits beside it, not inside it.
  - The footer shows no total.
  - An empty list shows "Total: 0".
  - Nothing shows while loading.
- **`DataTable.test.tsx`:** the two old total tests are now one test checking that the footer shows no total and keeps its left/right layout.
- **`Users.test.tsx`:** still passes unchanged.

</details>


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 23 Dec 2026, 09:36 | intake | claude-sonnet-5-5 | 7 | 12 s | $0.08 |
| 23 Dec 2026, 09:38 | build (new) | claude-opus-5-5 | 16 | 1 min 10 s | $0.43 |
| 23 Dec 2026, 09:41 | reviewer: code | claude-sonnet-5-5 | 4 | 7 s | $0.06 |
| 23 Dec 2026, 09:41 | reviewer: tests | claude-sonnet-5-5 | 4 | 8 s | $0.06 |
| 23 Dec 2026, 09:41 | approver | claude-sonnet-5-5 | 7 | 5 s | $0.05 |
| 23 Dec 2026, 09:45 | intake | claude-sonnet-5-5 | 5 | 9 s | $0.02 |
| 23 Dec 2026, 09:49 | intake | claude-sonnet-5-5 | 6 | 14 s | $0.05 |
| 23 Dec 2026, 09:51 | build (new) | claude-opus-5-5 | 23 | 1 min 31 s | $0.48 |
| **Total** | 8 runs | | 72 | 3 min 35 s | **$1.23** |

<!-- factory-report-summary {"issue": 50, "folder": "issue-50-2026-12-23", "title": "Total Task Count Updation", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/50", "pr": 51, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/51", "outcome": "Merged", "risk": "medium", "rounds": 1, "started": "2026-12-23T06:36:23+00:00", "finished": "2026-12-23T06:51:45+00:00", "cost": 1.2337, "has_report": true} -->
