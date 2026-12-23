# #38: Show the total task count next to the Tasks page heading

[Issue #38](https://github.com/yasirpucit/task-manager-frontend/issues/38) · [PR #39](https://github.com/yasirpucit/task-manager-frontend/pull/39)

| | |
|---|---|
| Outcome | Merged |
| Risk | low |
| Review rounds | 3 |
| Started | 21 Dec 2026, 13:32 (Asia/Qatar) |
| Finished | 21 Dec 2026, 13:58 (Asia/Qatar) |
| Total time | 25 min 44 s |
| Cost | $0.45, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 21 Dec 2026, 13:32 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50781112601) |
| 21 Dec 2026, 13:34 | build (new) | – | done, 2 files, +55/-1 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50781228575) |
| 21 Dec 2026, 13:36 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50781583450) |
| 21 Dec 2026, 13:37 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50781583450) |
| 21 Dec 2026, 13:51 | gate | 2 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50784032888) |
| 21 Dec 2026, 13:52 | review | 2 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50784032888) |
| 21 Dec 2026, 13:57 | gate | 3 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50785001801) |
| 21 Dec 2026, 13:58 | review | 3 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50785001801) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 21 Dec 2026, 13:32 | ready | low | 0 | no |

**Reason (ready):** The ticket is clear and small. It is a single-page change that uses the existing `pagination.total` value.

<details><summary>Final spec (21 Dec 2026, 13:32)</summary>

#### Goal
Show the total task count next to the Tasks page heading, e.g. "Tasks (12)".

#### Acceptance criteria
1. After tasks load, the heading area shows "Tasks" followed by the total in parentheses, using `pagination.total` from the existing list response (e.g. "Tasks (12)").
2. The count is the overall total, not the number of rows on the current page (e.g. a response with 5 rows and total 12 shows "(12)").
3. When the API returns no tasks (total 0), it shows "Tasks (0)".
4. The heading keeps its current style (`text-3xl font-bold text-foreground`). The count is a lighter colour (`text-muted-foreground`, normal weight).
5. No new API calls are made.

#### Plan
- `src/pages/Tasks.tsx` (~line 241): change `<h1 ...>Tasks</h1>` to `<h1 ...>Tasks <span className="text-muted-foreground font-normal">({pagination.total})</span></h1>`. `pagination` state already holds `total`, initially 0. Keep the h1 text accessible as "Tasks (N)".

#### Tests to add or update
- `src/pages/__tests__/Tasks.test.tsx` (follow the existing mocks): 
  - Mock the tasks API with 2 tasks and `pagination.total = 12`, and assert `Tasks (12)` appears.
  - Mock an empty list with total 0, and assert `Tasks (0)` appears.
- Check existing tests that query the heading by exact name "Tasks". Adjust them if they break.

#### Out of scope
- Counts per status or filter.
- Any API or backend changes.
- Changes to the pagination UI.

</details>

## Round 1

**Build (new), 21 Dec 2026, 13:34:** done, 2 files, +55/-1 · Show total task count next to the Tasks heading  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The Tasks page heading now shows the total number of tasks, for example "Tasks (12)". `bash scripts/checks.sh` passes: lint, typecheck, all 99 tests and the build.

**Change (`src/pages/Tasks.tsx`):**
- The `<h1>` now reads `Tasks (N)`, where N comes from `pagination.total` in the task list the page already loads. No new API calls.
- If the response has no pagination data, it falls back to 0.
- The heading keeps its classes (`text-3xl font-bold text-foreground`). The count is in a `<span>` with `text-muted-foreground font-normal`, so it looks lighter.
- Screen readers announce the heading as "Tasks (N)".

**New tests (`src/pages/__tests__/Tasks.test.tsx`):**
- A response with 2 rows and a total of 12 shows "Tasks (12)", and the tasks API is called only once. This covers criteria 1, 2 and 5.
- An empty list shows "Tasks (0)" (criterion 3).
- The heading keeps its style and the count has the lighter, normal-weight classes (criterion 4).

None of the existing unit tests or the e2e smoke test check for the exact text "Tasks", so none needed changing.

</details>

**Checks, 21 Dec 2026, 13:36:** checks passed

### Review (21 Dec 2026, 13:37)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

No findings. The diff meets all five acceptance criteria.

- **Criteria 1–3 (total and zero):** The heading renders `Tasks ({pagination?.total ?? 0})`, so it uses the overall `pagination.total` rather than the row count. It shows "Tasks (0)" when the total is 0.
- **Criterion 4 (style):** The `h1` keeps `text-3xl font-bold text-foreground`. The count span uses `text-muted-foreground font-normal`.
- **Criterion 5 (no new calls):** No new API calls were added. The first new test also asserts `getTasks` is called once.
- **Accessible name:** The `Tasks{" "}` plus span markup should give the heading the accessible name "Tasks (N)", which the tests query for. I checked this by reading the code. I didn't run the tests.
- **Tests:** `within` is already imported in the test file. The `tasksResponse` helper sets `total` to `tasks.length`, so the "(2)" and "(0)" cases match the fixtures. No existing test queries the heading by the exact name "Tasks".

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

The Tasks page heading now shows "Tasks (N)", using the existing pagination.total value. Only Tasks.tsx and its test file changed (56 lines). No new API calls, packages or sensitive paths. The code reviewer passed it against all five acceptance criteria. The security and test reviewers were skipped for this risk level. The reviewer did not run the tests.


## Round 2

**Checks, 21 Dec 2026, 13:51:** checks passed

### Review (21 Dec 2026, 13:52)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

No criteria are missed, and I found no blockers or majors.

- Criteria 1–3: the heading renders `Tasks ({pagination?.total ?? 0})`, so it uses the overall `pagination.total` and falls back to 0.
- Criterion 4: the h1 keeps `text-3xl font-bold text-foreground`. The count is a span with `text-muted-foreground font-normal`.
- Criterion 5: no API calls were added. One test asserts `getTasks` is called once.
- Tests: the new tests cover total 12 with 2 rows, an empty list showing "(0)", and the count styling. `within` is already imported in the test file, and the default mock's `tasksResponse` sets `total` to `tasks.length`. I did not run the tests.

- [nit] src/pages/Tasks.tsx:243 - The count shows "(0)" while the first fetch is still loading, because `pagination.total` starts at 0. This is brief and the spec allows it ("after tasks load"). To avoid it, hide the span until the first load completes.
- [nit] src/pages/Tasks.tsx:243 - `pagination?.total` is more defensive than the spec's plan, but it is harmless.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

The Tasks page heading now shows the overall count as "Tasks (N)", read from the existing `pagination.total`. The count is a muted, normal-weight span, and no API calls were added. The change touches one page and its test (56 lines). The code reviewer passed it with only nits: "(0)" can flash briefly during the first load, which the spec allows. Security and tests reviews were skipped for low risk.


## Round 3

**Checks, 21 Dec 2026, 13:57:** checks passed

### Review (21 Dec 2026, 13:58)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

No blockers. The change meets all five acceptance criteria.

1. The heading shows "Tasks (N)" from `pagination.total`, which is the overall total rather than the row count. An empty list gives "Tasks (0)".
2. The `h1` keeps `text-3xl font-bold text-foreground`. The count span has `text-muted-foreground font-normal`.
3. No new API calls were added. A test checks `getTasks` is called once.
4. The tests cover total 12 with 2 rows, an empty list giving (0), and the count styling. The `within` import already exists.

`pagination` comes from `useState` with a default, so `pagination?.total ?? 0` is only a null guard.

I read the diff and grepped `Tasks.tsx` and the test file. I did not run lint, typecheck or the tests.

[nit] src/pages/Tasks.tsx:244 - "(0)" shows while the first fetch is still loading, because the `pagination` state starts at `total: 0`. The spec accepts this, since it only requires the count after tasks load. If it matters, hide the count until the first load finishes.

[nit] src/pages/Tasks.tsx:244 - `pagination?.total` is redundant because `pagination` is always initialised. Using `pagination.total` would match the plan. `setPagination(pagination)` at line 89 could set it to undefined if the API omits it, so the guard is harmless.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

The Tasks page heading now shows "Tasks (N)" using the existing `pagination.total`, with a muted count span and no new API calls. The code review passed with only two nits. Tests cover total 12 with 2 rows, an empty list giving (0), and the count styling. The change touches one page and its test (56 lines) and no sensitive paths. The security and tests reviewers were skipped for this risk level. The code reviewer did not run lint, typecheck or the tests.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 21 Dec 2026, 13:32 | intake | claude-sonnet-5-5 | 5 | 9 s | $0.05 |
| 21 Dec 2026, 13:34 | build (new) | claude-opus-5-5 | 10 | 46 s | $0.23 |
| 21 Dec 2026, 13:37 | reviewer: code | claude-sonnet-5-5 | 5 | 8 s | $0.05 |
| 21 Dec 2026, 13:37 | approver | claude-sonnet-5-5 | 7 | 4 s | $0.04 |
| 21 Dec 2026, 13:52 | reviewer: code | claude-sonnet-5-5 | 4 | 7 s | $0.02 |
| 21 Dec 2026, 13:52 | approver | claude-sonnet-5-5 | 7 | 5 s | $0.02 |
| 21 Dec 2026, 13:58 | reviewer: code | claude-sonnet-5-5 | 5 | 10 s | $0.02 |
| 21 Dec 2026, 13:58 | approver | claude-sonnet-5-5 | 7 | 4 s | $0.02 |
| **Total** | 8 runs | | 50 | 1 min 34 s | **$0.45** |

<!-- factory-report-summary {"issue": 38, "folder": "issue-38-2026-12-21", "title": "Show the total task count next to the Tasks page heading", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/38", "pr": 39, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/39", "outcome": "Merged", "risk": "low", "rounds": 3, "started": "2026-12-21T10:32:46+00:00", "finished": "2026-12-21T10:58:30+00:00", "cost": 0.4464, "has_report": true} -->
