# #41: Add a rows-per-page selector to the DataTable pagination

[Issue #41](https://github.com/yasirpucit/task-manager-frontend/issues/41) · [PR #42](https://github.com/yasirpucit/task-manager-frontend/pull/42)

| | |
|---|---|
| Outcome | Merged |
| Risk | high |
| Review rounds | 3 |
| Started | 21 Dec 2026, 16:38 (Asia/Qatar) |
| Finished | 22 Dec 2026, 11:14 (Asia/Qatar) |
| Total time | 18 h 36 min |
| Cost | $1.52, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 21 Dec 2026, 16:38 | intake | – | needs_human: 4 questions | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50812883177) |
| 21 Dec 2026, 16:57 | intake | – | ready (risk medium) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50816284665) |
| 21 Dec 2026, 17:01 | build (new) | – | done, 5 files, +319/-86 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50816415516) |
| 21 Dec 2026, 17:03 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50817126489) |
| 21 Dec 2026, 17:04 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50817126489) |
| 22 Dec 2026, 09:09 | gate | 2 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50987251832) |
| 22 Dec 2026, 09:10 | review | 2 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50987251832) |
| 22 Dec 2026, 11:13 | gate | 3 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51007856767) |
| 22 Dec 2026, 11:14 | review | 3 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51007856767) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 21 Dec 2026, 16:38 | needs_human | medium | 4 | no |
| 21 Dec 2026, 16:57 | ready | medium | 0 | no |

**Questions asked:**

- 21 Dec 2026, 16:38: Pagination is server-side today (limit 5 sent to the API as skip/limit), so there is no loaded data to page client-side. Should the selector change `limit` and re-fetch with the existing skip/limit params (no new endpoints)? Or do you want something else?
- 21 Dec 2026, 16:38: The current page size is 5, not 10. Should the options be 10/20/50 with the default changing from 5 to 10 on Tasks and Users, or should 5 stay as the default and an option?
- 21 Dec 2026, 16:38: Should the selector appear on every DataTable (Tasks and Users), or be opt-in per page?
- 21 Dec 2026, 16:38: Is it fine to add a `Rows per page` select inside the DataTable that calls the existing `setPagination` with `{skip: 0, limit: n}` (this resets to page 1)?

**Reason (ready):** The human delegated the open questions to us. We resolved them as follows.
- The selector changes `limit` and re-fetches through the existing `skip`/`limit` params. Pagination is server-side, so there is no loaded data to slice, and no new endpoints or fields are needed.
- Options are 10, 20 and 50. The default becomes 10 on Tasks and Users, which currently use 5.
- The selector appears on every DataTable that gets pagination, so Tasks and Users both get it.
- Risk is medium because DataTable is a shared component and the Tasks and Users defaults change.

<details><summary>Final spec (21 Dec 2026, 16:57)</summary>

#### Goal
Let users choose how many rows each DataTable page shows (10, 20 or 50, default 10) through a "Rows per page" selector in the pagination bar.

**Resolved decisions** (the human said "do whatever is better"): pagination is server-side, so the selector sets `limit` and re-fetches via the existing `skip`/`limit` params. No API changes. The default page size moves from 5 to 10 on Tasks and Users. The selector shows on every DataTable that receives `pagination`.

#### Acceptance criteria
1. The pagination bar shows a labelled "Rows per page" shadcn Select on the left. The existing page controls stay right-aligned.
2. The options are exactly 10, 20 and 50. The selected value reflects `pagination.limit`.
3. Tasks and Users start with `limit` 10, so the first request is `getTasks(0, 10)` or `getAllPaginated(0, 10)`.
4. Choosing a value calls `setPagination` with `{ skip: 0, limit: n }`, so the table returns to page 1. The page re-fetches with the new limit, and the existing effects already do this.
5. The page count follows the API's `totalPages`. For example, 45 rows at limit 20 gives 3 pages, which the page computes from the response.
6. When `totalPages` is 1, both previous and next are disabled.
7. The select is keyboard-accessible (Radix Select) and has a visible label tied to the trigger, via `<label htmlFor>` or `aria-label`.
8. No new endpoints or fields are added. Only the `limit` value sent changes.
9. The selector stays visible when the bar is shown. The bar keeps its current condition (`pagination && data.length > 0 && !loading`).
10. The current page-control behaviour is unchanged. The prev, next and number buttons work as before.

#### Plan
- `src/components/common/dataTable.tsx`:
  - Change the bar container to `flex items-center justify-between`.
  - Put on the left a label "Rows per page" plus a `Select` from `@/components/ui/select` (options 10/20/50, `value={String(pagination.limit)}`).
  - On change, call `pagination.setPagination(prev => ({ ...prev, skip: 0, limit: Number(v) }))`.
  - Wrap the existing page controls in a right-aligned `div` with the same `gap-2`.
  - Define `PAGE_SIZE_OPTIONS = [10, 20, 50]`. Put it in `src/constants/` only if an obvious file exists. Otherwise define it in the component.
- `src/pages/Tasks.tsx` and `src/pages/Users.tsx`: change the initial `limit` from 5 to 10. In Users, also change the `fetchUsers` default parameter `limit = 5` to 10.
- Check that the page-level `setPagination(response.pagination)` keeps `limit` in sync. The API returns the limit it applied. If the response lacks `limit`, keep the requested one.

#### Tests to add or update
- `src/components/common/__tests__/DataTable.test.tsx`:
  - The selector renders with the "Rows per page" label and the options 10/20/50.
  - The selector shows the value from `pagination.limit` (10).
  - Selecting 20, then 50, calls `setPagination`. Run the updater against `{skip: 20, limit: 10}` and expect `{skip: 0, limit: n}`.
  - With `totalPages: 1`, prev and next are disabled.
  - The page-number buttons render according to `totalPages` (3 buttons for `totalPages` 3).
  - Update the existing tests that use `limit: 5` where needed.
- `src/pages/__tests__/Tasks.test.tsx`: update the mocks and assertions from limit 5 to 10. Add a test that choosing 20 re-calls `tasksApi.getTasks(0, 20)`.
- If a Users test exists, update it the same way.
- E2E: no new routes, so `e2e/smoke.spec.ts` needs no new page. Check that it doesn't assert on 5 rows.
- Run `scripts/checks.sh`, or lint, typecheck, test and build.

#### Out of scope
- Client-side slicing and any API or backend change.
- Persisting the chosen page size (localStorage or URL).
- Page-size options other than 10/20/50.
- Refactoring the page-number logic.

</details>

## Round 1

**Build (new), 21 Dec 2026, 17:01:** done, 5 files, +319/-86 · Add rows-per-page selector to DataTable pagination  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

I added a "Rows per page" selector (10, 20 or 50) to the DataTable pagination bar, and the Tasks and Users pages now start at 10 rows instead of 5. `scripts/checks.sh` passes: lint, typecheck, all 111 tests and the build.

**How it works:** the selector sits on the left of the bar and the existing page buttons stay on the right. It uses the existing shadcn Select with a visible label linked to it, so it works from the keyboard. Picking a size goes back to page 1 and fetches again with the new limit. Paging happens on the server, so no data is sliced in the browser. There are no new endpoints or fields; only the `limit` value sent to the API changes. The page count still comes from the API's `totalPages`. The page buttons and their behaviour are unchanged; I only re-indented them inside a new right-aligned wrapper.

**Changes:**
- `src/components/common/dataTable.tsx`: the bar now has the selector on the left and the page controls on the right. The options are defined in the component because no existing constants file fit.
- `src/pages/Tasks.tsx` and `src/pages/Users.tsx`: the starting page size and the Users fetch default are now 10. One small addition: if the API response leaves out `limit`, the page keeps the size it asked for.

**Tests:**
- **DataTable:** covers the label and its position on the left, the exact options 10/20/50, the default of 10 and showing the current size. It also checks that picking 20 or 50 goes back to page 1 at the new size, that it works by keyboard, and that the page buttons match `totalPages`. With a single page, previous and next are disabled, and the selector is hidden while loading. Existing tests now use 10 instead of 5.
- **Tasks page:** the first request is `getTasks(0, 10)`, with 10 rows shown. Going to page 2 and then picking 20 fetches `getTasks(0, 20)`, shows 3 pages for 45 tasks and highlights page 1. Picking 50 shows all 45 tasks with previous and next disabled.

There is no Users page test to update. The E2E smoke tests didn't need changes: the mock API pages by whatever limit is sent and no test checks for 5 rows.

</details>

**Checks, 21 Dec 2026, 17:03:** checks passed

### Review (21 Dec 2026, 17:04)

Routing: code (sonnet), tests (sonnet); skipped: security (risk medium)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | yes | sonnet | success |

<details><summary>Findings: code</summary>

The change meets every acceptance criterion. I read the code and the tests but did not run `scripts/checks.sh`, the tests or the build.

What I checked:
- **Layout and options:** `dataTable.tsx` puts a labelled "Rows per page" Select on the left, with options 10, 20 and 50. The label is tied to the trigger through `htmlFor` and `useId`. The page controls are wrapped in a right-aligned `div` and their logic is unchanged.
- **Page size change:** choosing a value calls `setPagination` with `skip: 0` and the new limit. The effects in both pages already depend on `pagination.skip` and `pagination.limit`, so they re-fetch.
- **Defaults:** `Tasks.tsx` and `Users.tsx` now start at 10, and the `fetchUsers` default is also 10.
- **Bar condition:** it is unchanged, so the selector hides while loading or when there is no data, as the spec says.
- **Other `limit: 5` uses:** a search of `src` and `e2e` found no remaining ones, and the only 5-row slice is unrelated mock dashboard data in `e2e/mock-api.ts`.
- **API:** no calls or endpoints were added.
- **Tests:** they cover the default, 20 and 50, reset to page 1, keyboard use, page count and disabled previous/next.

Findings:
[nit] src/pages/Tasks.tsx:90 and src/pages/Users.tsx:63 - `setPagination({ ...pagination, limit: pagination?.limit ?? limit })` is not safe when `pagination` is missing. The spread would leave `skip`, `totalPages` and the other fields undefined, and `skip` is read by the fetch effect. The old code would also have broken in that case, so this is no worse. If you want a guard, merge onto the previous state, for example `setPagination(prev => ({ ...prev, ...pagination, limit: pagination?.limit ?? limit }))`.
[nit] src/pages/__tests__/Tasks.test.tsx (heading test) - `totalPages` changed from 3 to 2 alongside the limit change. This is correct for 12 rows at 10 per page, but it is a small unrelated edit.
[nit] No Users page test was added. The spec only says to update one if it exists, and none does.

VERDICT: pass

</details>
<details><summary>Findings: tests</summary>

Checks exit code 0: lint, tests (111 passed in 10 files) and build all passed.

| Criterion | Test | Covered |
|---|---|---|
| 1. Labelled "Rows per page" Select on the left; page controls right-aligned | DataTable: "shows a labelled selector on the left…" (checks the `justify-between` class and that the first child holds the trigger) | yes |
| 2. Options exactly 10/20/50; value reflects `pagination.limit` | DataTable: "offers exactly 10, 20 and 50", "reflects the current limit" | yes |
| 3. Tasks starts at `getTasks(0, 10)` | Tasks: "renders the task list" and "starts with 10 rows per page" | yes |
| 3. Users starts at `getAllPaginated(0, 10)` | none (no Users test file exists) | **no** |
| 4. Choosing a value calls `setPagination` with `{skip: 0, limit: n}` and re-fetches | DataTable: `it.each([20, 50])`, keyboard test; Tasks: "re-fetches from page 1 with the new limit…" | yes |
| 5. Page count follows `totalPages` (45 rows at 20 per page = 3 pages) | DataTable: "renders one page button per page"; Tasks: 45 rows at 20 shows button 3 and no button 4 | yes |
| 6. `totalPages` 1 disables previous and next | DataTable: "disables previous and next…"; Tasks: 50 per page | yes |
| 7. Keyboard-accessible with a visible label | DataTable: "can be operated with the keyboard"; `getByRole("combobox", {name})` proves the label is tied to the trigger | yes |
| 8. No new endpoints or fields | no new API calls in the diff | yes |
| 9. Bar keeps its condition | DataTable: "hides the selector while loading" (the existing "hides the controls while loading" test is also kept) | yes |
| 10. Existing page controls unchanged | existing prev, next and page-number tests, updated to limit 10 | yes |

Test quality is good. The tests use roles and `userEvent`, and the API is mocked. Nothing is skipped or weakened, and no snapshots are used. The Tasks tests mock the server paging, so they would fail if the limit wiring broke.

Findings:
- [minor] src/pages/Users.tsx:49-63 - The Users change (limit 5 to 10, the `fetchUsers` default, and the `pagination?.limit ?? limit` fallback) has no test, so criterion 3 is unproven for Users. The spec only asks for Users tests "if a Users test exists", and none does, so this isn't a blocker. Suggested fix: add a small `Users.test.tsx` that mocks `userApi` and asserts `getAllPaginated(0, 10)`.
- [minor] src/pages/__tests__/Tasks.test.tsx - The `pagination?.limit ?? limit` fallback, which the spec says to check, has no test where the API response omits `limit`. Suggested fix: add one test with a response that has no `limit`.
- [nit] DataTable.test.tsx:55 - The layout test finds the bar through `parentElement.parentElement` and asserts the `justify-between` class. That ties it to the DOM structure and CSS, which is brittle. It's acceptable here because there is no semantic way to check alignment.
- [nit] e2e/mock-api.ts:15 - The mock API defaults to a limit of 5 when none is sent. The app now always sends a limit, so this is harmless. It needs no change.

TESTS: pass

</details>

**Approver** (sonnet): `approve`, risk high, action `human`

The change adds a labelled "Rows per page" Select (10, 20, 50) to the shared DataTable, and Tasks and Users now default to a limit of 10. Both reviews pass and every acceptance criterion is covered. No API or type changes, and no sensitive paths touched. The security review was skipped for this risk level. The remaining findings are nits or minor test gaps: there is no Users test, and nothing tests a response without `limit`. Risk is high only because the diff is 405 changed lines, which is over the 400-line threshold.


## Round 2

**Checks, 22 Dec 2026, 09:09:** checks passed

### Review (22 Dec 2026, 09:10)

Routing: code (sonnet), tests (sonnet); skipped: security (risk medium)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | yes | sonnet | success |

<details><summary>Findings: code</summary>

I found no blockers or majors, only one minor and one nit.

Every acceptance criterion in the spec is covered.

- **Selector:** it sits on the left, labelled "Rows per page" through `htmlFor` and the trigger `id`. It offers 10, 20 and 50, and takes its value from `pagination.limit`.
- **Reset to page 1:** a change calls `setPagination` with `skip: 0, limit: n`. The existing effects then re-fetch.
- **Defaults and paging:** Tasks and Users now start at limit 10, and `fetchUsers` defaults to 10. The page controls are wrapped in a right-aligned `div`. The bar's show condition is unchanged, and the page logic is only re-indented.
- **API:** no endpoints or fields were added.
- **Tests:** the new tests cover the spec's cases, including keyboard use and the 45-rows-at-20-per-page case.

I did not run `scripts/checks.sh` or the tests; this is from reading the diff and code.

- `[minor]` src/pages/Tasks.tsx:90 and src/pages/Users.tsx:63 - `setPagination({ ...pagination, limit: pagination?.limit ?? limit })` guards against a missing `limit`, but a missing `pagination` would give an object without `totalPages`. Before the change, `setPagination(undefined)` would have broken in the same way, so nothing regresses. Use `pagination?.limit ?? limit` only if you want the fallback to cover that case too, or drop the optional chaining so the intent is clear.
- `[nit]` e2e/mock-api.ts:15 - the mock API still defaults `limit` to 5. The pages now always send an explicit limit, so this has no effect. It is worth aligning for consistency, and the spec asked only that e2e not assert on 5 rows. I found no such assertion in the grep.

VERDICT: pass

</details>
<details><summary>Findings: tests</summary>

#### Criteria to tests

| # | Criterion | Test(s) | Covered |
|---|---|---|---|
| 1 | Labelled "Rows per page" Select on the left; page controls right-aligned | DataTable: "shows a labelled selector on the left…". It checks the combobox name, `justify-between` and that the first child holds the trigger. | Yes. The right alignment of the controls is only implied by `justify-between`, not asserted. |
| 2 | Options are exactly 10, 20, 50, and the value reflects `pagination.limit` | "offers exactly 10, 20 and 50"; "reflects the current limit" | Yes |
| 3 | Tasks and Users start at limit 10 | Tasks: "starts with 10 rows per page" and `getTasks(0, 10)`. Users: none. | Tasks yes, Users **no** |
| 4 | Choosing a value calls `setPagination` with `{skip: 0, limit: n}` and re-fetches | DataTable: `it.each([20, 50])` "selecting %i sets the limit and returns to page 1". Tasks: "re-fetches from page 1 with the new limit…". That test moves to page 2 first, then asserts `getTasks(0, 20)`. | Yes |
| 5 | Page count follows `totalPages` (45 rows at 20 per page = 3 pages) | Tasks: the same re-fetch test asserts buttons 1–3 and no 4. DataTable: "renders one page button per page from totalPages". | Yes |
| 6 | With `totalPages` 1, prev and next are disabled | DataTable: "disables previous and next when everything fits on one page". Tasks: "shows everything on one page with 50 rows per page". | Yes |
| 7 | Keyboard-accessible, with a visible label tied to the trigger | "can be operated with the keyboard". The combobox is found by the accessible name "Rows per page", and `toBeVisible` is checked on the label text. | Yes |
| 8 | No new endpoints or fields | The diff touches no `src/api/` files. The mocked `getTasks` is only called with `(skip, limit)`. | Yes |
| 9 | The bar keeps its condition (`pagination && data.length > 0 && !loading`) | "hides the selector while loading". The existing "hides the controls while loading" test also still passes. | Yes. The empty-data case is not asserted for the selector. |
| 10 | Existing page-control behaviour unchanged | The existing prev, next and number-click tests in "DataTable pagination" are kept and updated to limit 10. | Yes |
| – | Unit tests for default 10, switching to 20 and 50, reset to page 1, and page count | All of the above | Yes |
| – | `scripts/checks.sh` passes | `checks-results.txt`: lint is clean, 10 files and 111 tests passed, the build succeeded, and the exit code is 0. | Yes |

#### Test quality
- The tests use RTL the way a user would: `getByRole("combobox", { name })`, `userEvent` clicks and keyboard input, and option roles.
- The tests use no internal state, and none are skipped or removed. The assertion changes are limit 5→10 and skip 5→10 or 10→20, which match the new default.
- The Tasks tests mock `tasksApi` with a paging mock that mirrors the server. They would fail if the limit or reset-to-page-1 behaviour broke.
- The `toHaveClass("bg-primary")` check on the current-page button in the Tasks test (`Tasks.test.tsx:510`) and the `justify-between` class check in DataTable both assert CSS classes. They are weak but acceptable.

#### Findings
- [minor] `src/pages/Users.tsx:52,56` - The Users change has no test: the default limit 10, the `fetchUsers` default parameter, and the `limit` fallback `pagination?.limit ?? limit`. The spec only requires updating a Users test if one exists, and none does, so this is not a blocker. Fix: add a small `Users.test.tsx` asserting `userApi.getAllPaginated` is called with `(0, 10)` and with `(0, 20)` after choosing 20.
- [minor] `src/pages/Tasks.tsx:90` - The new fallback that keeps the requested limit when the API omits it has no test. Fix: add a Tasks test where the mocked response has no `pagination.limit`, and assert the selector still shows the requested value.
- [nit] `src/components/common/__tests__/DataTable.test.tsx:55-57` - The alignment check uses `parentElement.parentElement`, which is brittle. It also doesn't assert that the controls sit in the right-hand group. Fix: assert that the last child of the bar contains the prev and next buttons.

TESTS: pass

</details>

**Approver** (sonnet): `approve`, risk high, action `human`

The change adds a "Rows per page" selector (10/20/50) to the shared DataTable. Tasks and Users now default to a limit of 10. Changing the value resets to page 1 and re-fetches through the existing skip/limit params. No API or type changes were made. The code review passed with one minor finding and one nit. The test review passed, and checks.sh is green (111 tests, lint, build). The remaining findings are minor: Users has no test, and the missing-limit fallback has no test. The security review was skipped for the medium risk level. Risk is high because the diff changes 405 lines, which is over the 400-line threshold. The change also touches a shared component and page defaults, which would be medium on their own.


## Round 3

**Checks, 22 Dec 2026, 11:13:** checks passed

### Review (22 Dec 2026, 11:14)

Routing: code (sonnet), tests (sonnet); skipped: security (risk medium)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | yes | sonnet | success |

<details><summary>Findings: code</summary>

The diff meets every acceptance criterion in the spec. I found nothing that should block it, and I didn't run `scripts/checks.sh` or the tests.

- **Selector and layout:** The bar is now `justify-between`. The left side has a "Rows per page" `<label htmlFor>` tied to a shadcn `SelectTrigger` through `useId`. The page controls sit in a right-aligned wrapper.
- **Options and value:** The options are 10, 20 and 50, and the value comes from `pagination.limit`.
- **Reset to page 1:** Choosing a size sets `skip: 0` and the new `limit` in one `setPagination` call. The existing effect on `skip`/`limit` then fires a single fetch, so there is no double fetch or loop.
- **Defaults:** `Tasks` and `Users` now start at limit 10, and the `fetchUsers` default parameter is 10 as well.
- **Bar condition and API:** The bar's condition is unchanged, and no API calls were added or changed.
- **Tests:** The DataTable tests cover the label, the three options, the default, 20 and 50, the keyboard path, page-count buttons, and prev/next disabled at `totalPages` 1. The Tasks page tests cover re-fetching with `getTasks(0, 20)` and a 45-row, 3-page case.

[minor] src/pages/Users.tsx:62 - `setPagination({ ...pagination, limit: pagination?.limit ?? limit })` handles an undefined `pagination` badly. It sets `{limit}` with no `skip`, `totalPages` or `page`, which would then produce NaN or a broken state. The same line is in src/pages/Tasks.tsx:90. Before the change, an undefined value was also broken, so this isn't a regression. If you want to keep the fallback, spread it with explicit defaults. Otherwise only default `limit`.

[minor] src/pages/__tests__ - The spec says to update a Users test "if one exists", and none does. No test covers `getAllPaginated(0, 10)` or the new Users default. I'd add a small one, since the Users default changed and `Users.tsx` has no coverage.

[nit] e2e/mock-api.ts:15 - The mock API's fallback limit is still 5. The app now always sends `limit`, so this has no effect. I'm only noting it because the spec said to check e2e for 5-row assumptions.

[nit] src/components/common/__tests__/DataTable.test.tsx:55 - The test finds the bar with `prevButton()?.parentElement?.parentElement`, which breaks if the markup nesting changes. Consider a more robust query, though it works today.

VERDICT: pass

</details>
<details><summary>Findings: tests</summary>

All 10 spec criteria are covered, except that nothing tests the Users page default of 10. The suite passed: 10 files, 111 tests, exit code 0, and lint and build were clean.

| Criterion | Test | Covered |
|---|---|---|
| 1. Labelled selector on the left, page controls right | DataTable: "shows a labelled selector on the left with 10 selected by default" | Yes. It checks the `justify-between` class and the selector's position, which is a structural check. |
| 2. Options exactly 10/20/50; value reflects `pagination.limit` | "offers exactly 10, 20 and 50"; "reflects the current limit" | Yes |
| 3. Tasks starts with `getTasks(0, 10)` | Tasks: "renders the task list…" and "starts with 10 rows per page" | Yes |
| 3. Users starts with `getAllPaginated(0, 10)` | None | **No** |
| 4. Choosing a value calls `setPagination` with `{skip: 0, limit: n}` and re-fetches | DataTable: "selecting %i sets the limit and returns to page 1" (20 and 50); Tasks: "re-fetches from page 1 with the new limit…" calls `getTasks(0, 20)` | Yes |
| 5. Page count follows `totalPages` (45 rows at 20 per page = 3 pages) | Tasks: "re-fetches…" (3 buttons, no 4); DataTable: "renders one page button per page from totalPages" | Yes |
| 6. `totalPages` 1 disables previous and next | DataTable: "disables previous and next when everything fits on one page"; Tasks: "shows everything on one page with 50 rows per page" | Yes |
| 7. Keyboard-accessible with a visible label | "can be operated with the keyboard"; the `combobox` role query by name "Rows per page" proves the label is tied to the trigger | Yes |
| 8. No API changes | No test; the diff only changes the `limit` value sent | Yes (diff review) |
| 9. Bar keeps its condition | "hides the selector while loading" | Yes |
| 10. Page controls unchanged | The existing prev/next/number tests, updated to limit 10 | Yes |

**Findings**
- [minor] `src/pages/Users.tsx:49,55` - The Users default changed from 5 to 10 in both the initial state and the `fetchUsers` default parameter. No Users test exists in `src/pages/__tests__/`, so a regression there would go unnoticed. Add a small `Users.test.tsx` that mocks `userApi` and asserts `getAllPaginated(0, 10)`. The spec only asks to update a Users test if one exists, so this isn't a blocker.
- [minor] `src/pages/Tasks.tsx:89` and `src/pages/Users.tsx:62` - The new fallback `limit: pagination?.limit ?? limit` has no test. Every mock returns a `limit`. Add a Tasks test whose response omits `pagination.limit` and check the selector still shows the requested size.
- [nit] `e2e/mock-api.ts:15` - The mock API defaults `limit` to 5. The app now always sends `limit`, so this has no effect, and no e2e test asserts on 5 rows. Optionally change it to 10 for consistency.
- [nit] `src/pages/__tests__/Tasks.test.tsx` (new tests) - `toHaveClass("bg-primary")` asserts on a CSS class to show page 1 is active. Prefer asserting the call arguments or `aria-current`, if the button sets it.
- [nit] `src/components/common/__tests__/DataTable.test.tsx:55-57` - The layout check uses `parentElement.parentElement` and the `justify-between` class, which is brittle. It's acceptable for a layout criterion.

The API layer is mocked in all of the new tests, and none are skipped or weakened. The one assertion edit was the Tasks heading-count mock (`totalPages` 3 → 2 with limit 10), which is consistent with 12 rows.

TESTS: pass

</details>

**Approver** (sonnet): `approve`, risk high, action `human`

The change adds a labelled "Rows per page" selector (10, 20 and 50) to the shared DataTable. The default page size on Tasks and Users moves from 5 to 10. It reuses the existing skip/limit params, so there are no API changes. The code reviewer passed it and the tests reviewer passed it (111 tests green, lint and build clean). The security reviewer was skipped at medium risk. Only minor and nit findings remain: there is no Users test for the new default of 10, and the `pagination?.limit ?? limit` fallback is a bit loose. Risk is high only because the diff is 405 changed lines, which is over the 400-line threshold. It also touches a shared component.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 21 Dec 2026, 16:38 | intake | claude-sonnet-5-5 | 5 | 10 s | $0.03 |
| 21 Dec 2026, 16:57 | intake | claude-sonnet-5-5 | 6 | 18 s | $0.05 |
| 21 Dec 2026, 17:01 | build (new) | claude-opus-5-5 | 31 | 2 min 8 s | $0.69 |
| 21 Dec 2026, 17:04 | reviewer: code | claude-sonnet-5-5 | 6 | 13 s | $0.10 |
| 21 Dec 2026, 17:04 | reviewer: tests | claude-sonnet-5-5 | 6 | 12 s | $0.09 |
| 21 Dec 2026, 17:04 | approver | claude-sonnet-5-5 | 7 | 5 s | $0.06 |
| 22 Dec 2026, 09:10 | reviewer: code | claude-sonnet-5-5 | 5 | 11 s | $0.09 |
| 22 Dec 2026, 09:10 | reviewer: tests | claude-sonnet-5-5 | 4 | 14 s | $0.09 |
| 22 Dec 2026, 09:10 | approver | claude-sonnet-5-5 | 7 | 5 s | $0.06 |
| 22 Dec 2026, 11:14 | reviewer: code | claude-sonnet-5-5 | 6 | 14 s | $0.10 |
| 22 Dec 2026, 11:14 | reviewer: tests | claude-sonnet-5-5 | 6 | 13 s | $0.10 |
| 22 Dec 2026, 11:14 | approver | claude-sonnet-5-5 | 7 | 6 s | $0.06 |
| **Total** | 12 runs | | 96 | 4 min 7 s | **$1.52** |

<!-- factory-report-summary {"issue": 41, "folder": "issue-41-2026-12-21", "title": "Add a rows-per-page selector to the DataTable pagination", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/41", "pr": 42, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/42", "outcome": "Merged", "risk": "high", "rounds": 3, "started": "2026-12-21T13:38:14+00:00", "finished": "2026-12-22T08:14:52+00:00", "cost": 1.5193, "has_report": true} -->
