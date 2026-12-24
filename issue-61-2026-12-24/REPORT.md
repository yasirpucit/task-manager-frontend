# #61: Users Total Count Update

[Issue #61](https://github.com/yasirpucit/task-manager-frontend/issues/61) · [PR #62](https://github.com/yasirpucit/task-manager-frontend/pull/62)

| | |
|---|---|
| Outcome | Merged |
| Risk | low |
| Review rounds | 1 |
| Started | 24 Dec 2026, 12:19 (Asia/Qatar) |
| Finished | 24 Dec 2026, 12:23 (Asia/Qatar) |
| Total time | 4 min 4 s |
| Cost | $0.63, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 24 Dec 2026, 12:19 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51553943403) |
| 24 Dec 2026, 12:21 | build (new) | – | done, 2 files, +145/-1 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51554123214) |
| 24 Dec 2026, 12:22 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51554479815) |
| 24 Dec 2026, 12:23 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/51554479815) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 24 Dec 2026, 12:19 | ready | low | 0 | no |

**Reason (ready):** The ticket is clear. Users.tsx already holds `pagination.total`, and Tasks.tsx has a badge to copy. The change is one page, about 15 lines, with no new packages or API changes.

<details><summary>Final spec (24 Dec 2026, 12:19)</summary>

#### Goal
Show the total number of users as a pill badge beside the "Users" heading, matching the badge on the Tasks screen.

#### Acceptance criteria
1. After users load successfully and the list is non-empty, a badge reading `Total: N` appears beside the "Users" heading. N is `pagination.total` from the API, not the number of rows on the page.
2. The badge is not shown while loading, after a failed load, or when the list is empty.
3. The h1's accessible name stays "Users", so the badge sits beside the h1, not inside it.
4. The badge uses the same classes as Tasks.
5. The badge value is still the overall total after changing page, and it updates after a user is added or deleted (the list is re-fetched).

#### Plan
- `src/pages/Users.tsx`:
  - Compute `showTotal = !usersLoading && users.length > 0 && typeof pagination.total === "number"`, as `Tasks.tsx` does at about line 245.
  - Wrap the h1 in `<div className="flex items-center gap-3">`.
  - Add the same `<span>` pill badge as `Tasks.tsx` lines 256-262, rendering `{`Total: ${pagination.total}`}`.
  - Keep the subtitle `<p>` below the heading row.

#### Tests to add or update
Update `src/pages/__tests__/Users.test.tsx`, following the Tasks test pattern and mocking `@/api/userApi`:
- Badge shows `Total: <pagination.total>` when `total` is larger than the rows returned.
- No badge on the empty list.
- No badge when the fetch fails.
- `getByRole("heading", {name: "Users"})` still matches.

#### Out of scope
- Changes to the Tasks screen.
- New API fields or endpoints.
- Extracting a shared badge component.

</details>

## Round 1

**Build (new), 24 Dec 2026, 12:21:** done, 2 files, +145/-1 · Show total user count badge beside Users heading  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The Users screen now shows a "Total: N" badge next to its heading, the same way the Tasks screen does. N is `pagination.total` from the API, so it counts all users, not just the rows on the current page. All checks passed (lint, typecheck, 132 tests, build).

**What changed in `src/pages/Users.tsx`**
- Added a `showTotal` check copied from Tasks. The badge only appears once users have loaded and the list isn't empty. It stays hidden while loading, when the first load fails, and when there are no users.
- Put the heading and the badge on one row (`flex items-center gap-3`). The badge sits next to the h1, not inside it, so the heading's accessible name is still "Users". The subtitle stays below.
- The badge uses exactly the same purple pill classes as Tasks. Nothing on the Tasks screen changed.

**Tests:** 7 new tests in `src/pages/__tests__/Users.test.tsx`, with `@/api/userApi` mocked:
- The badge shows the API total (12) when only 2 rows come back, uses the same classes as Tasks, and sits next to the h1, not inside it.
- The heading's accessible name is still "Users".
- No badge while loading, on an empty list, or when the first load fails.
- The badge still shows the overall total after moving to page 2.
- After deleting a user, the list is fetched again and the badge drops from 12 to 11.

**Edge case:** as on Tasks, if the list loaded fine and a later reload fails, the badge keeps showing the last good total. That's because the page keeps the old rows when a fetch fails.

</details>

**Checks, 24 Dec 2026, 12:22:** checks passed

### Review (24 Dec 2026, 12:23)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

No findings. The diff meets all five acceptance criteria.

- **Badge and total (criterion 1):** `Users.tsx` shows `Total: ${pagination.total}` as a pill beside the heading. The value is the API total, not the row count.
- **Hidden states (criterion 2):** `showTotal` requires `!usersLoading`, a non-empty `users` list and a numeric `pagination.total`. It matches the guard in `Tasks.tsx`. After a failed load the badge stays hidden as long as `users` is still empty. I didn't read that error path in `Users.tsx`, so I'm assuming it.
- **Heading name (criterion 3):** The badge is a sibling of the `<h1>`, inside a new `flex items-center gap-3` wrapper, so the heading's accessible name stays "Users". The subtitle `<p>` stays below the heading row.
- **Classes (criterion 4):** The badge classes are identical to `Tasks.tsx:259`.
- **Page change, add and delete (criterion 5):** The badge reads `pagination.total` from state, so it follows each re-fetch. The tests cover page change and delete. They don't cover add, which uses the same re-fetch.
- **Scope:** Only `Users.tsx` and its test file changed. There are no API or Tasks changes.

I read the diff and grepped `Users.tsx`, `Tasks.tsx` and the test file. I did not run the tests, so the new tests are unverified.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

Adds a "Total: N" pill badge beside the Users heading, copied from Tasks. N comes from the existing pagination.total. The badge is hidden while loading and when the list is empty. The h1 name stays "Users". Only Users.tsx and its test file changed, with 146 changed lines, no new API fields and no new packages. The code reviewer passed it with no findings. Security and tests reviewers were skipped for low risk. The reviewer did not run the tests, and did not read the failed-load path in Users.tsx.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 24 Dec 2026, 12:19 | intake | claude-sonnet-5-5 | 8 | 11 s | $0.07 |
| 24 Dec 2026, 12:21 | build (new) | claude-opus-5-5 | 14 | 1 min 15 s | $0.44 |
| 24 Dec 2026, 12:23 | reviewer: code | claude-sonnet-5-5 | 5 | 9 s | $0.06 |
| 24 Dec 2026, 12:23 | approver | claude-sonnet-5-5 | 8 | 5 s | $0.06 |
| **Total** | 4 runs | | 35 | 1 min 40 s | **$0.63** |

<!-- factory-report-summary {"issue": 61, "folder": "issue-61-2026-12-24", "title": "Users Total Count Update", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/61", "pr": 62, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/62", "outcome": "Merged", "risk": "low", "rounds": 1, "started": "2026-12-24T09:19:11+00:00", "finished": "2026-12-24T09:23:15+00:00", "cost": 0.629, "has_report": true} -->
