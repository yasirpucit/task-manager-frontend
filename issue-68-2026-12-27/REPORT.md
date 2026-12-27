# #68: Change the password field label on the login page

[Issue #68](https://github.com/yasirpucit/task-manager-frontend/issues/68) · [PR #69](https://github.com/yasirpucit/task-manager-frontend/pull/69)

| | |
|---|---|
| Outcome | Not planned |
| Risk | high |
| Review rounds | 1 |
| Started | 27 Dec 2026, 22:33 (Asia/Qatar) |
| Finished | 27 Dec 2026, 22:36 (Asia/Qatar) |
| Total time | 2 min 48 s |
| Cost | $0.30, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 27 Dec 2026, 22:33 | intake | – | ready (risk high) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52160313469) |
| 27 Dec 2026, 22:34 | build (new) | – | done, 2 files, +11/-8 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52160385645) |
| 27 Dec 2026, 22:36 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52160550394) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 27 Dec 2026, 22:33 | ready | high | 0 | no |

**Reason (ready):** The ticket is a one-line label text change with clear, testable criteria, and the code location is known (Login.tsx, `<Label htmlFor="password">`). Risk is high only because Login.tsx is on the high-risk file list. The change is cosmetic and touches no auth logic. The existing tests query the old label text and must be updated.

<details><summary>Final spec (27 Dec 2026, 22:33)</summary>

#### Goal
The login page's password field label reads "Your password" instead of "Password".

#### Acceptance criteria
1. On the login page, the label linked to the password input (`htmlFor="password"`) has text "Your password". Test: `getByLabelText("Your password")` finds the input.
2. The input keeps `id="password"` and `type="password"` (it toggles to text only via the show/hide button). The placeholder is unchanged.
3. The label is still associated with the input. Test: `getByLabelText("Your password")` returns the input element.
4. No changes to auth logic, API calls, token handling, validation, or the show/hide button's aria-label ("Show password"/"Hide password").
5. Existing login tests pass and `scripts/checks.sh` passes.

#### Plan
- `src/pages/Login.tsx` line ~100: change `<Label htmlFor="password">Password</Label>` to `<Label htmlFor="password">Your password</Label>`. Make no other edits.
- `src/pages/__tests__/Login.test.tsx`: replace every `getByLabelText("Password")` with `getByLabelText("Your password")`. These are at lines 59, 82, 97, 112, 123, 148 and 165. The string match is exact, so the old queries would fail after the change. In the first test ("renders the heading, fields and submit button"), also assert that the input has `type="password"`.

#### Tests to add or update
- Update the existing login tests as above. The label-text and type assertion in the first test covers the new label.
- Do not use a regex like /password/i. It would also match the "Show password" button's aria-label.

#### Out of scope
- Changes to the signup page or other password labels.
- Changes to the placeholder, validation, or auth logic.
- Changes to the "Email" label or to the show/hide button text.

</details>

## Round 1

**Build (new), 27 Dec 2026, 22:34:** done, 2 files, +11/-8 · Rename login password label to "Your password"  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The password field on the login page is now labelled "Your password" instead of "Password". `scripts/checks.sh` passes: lint, all 147 tests and the build.

**Changes:**
- `src/pages/Login.tsx`: I edited only the label text (`<Label htmlFor="password">Your password</Label>`). The input's `id="password"`, its `type="password"` with the show/hide toggle, the placeholder, validation, auth logic and the "Show password"/"Hide password" button labels are unchanged.
- `src/pages/__tests__/Login.test.tsx`: the seven lookups that found the field by its old label now use the exact text "Your password". As the spec required, they don't use a loose pattern that would also match the "Show password" button. The first test also checks that the field found by the new label has `type="password"` and `id="password"`, which shows the label is still linked to the input.

I searched `e2e/` for label lookups of "Password" and found none, so no end-to-end tests needed updating.

</details>

**Checks, 27 Dec 2026, 22:36:** checks passed


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 27 Dec 2026, 22:33 | intake | claude-sonnet-5-5 | 6 | 10 s | $0.07 |
| 27 Dec 2026, 22:34 | build (new) | claude-opus-5-5 | 13 | 40 s | $0.24 |
| **Total** | 2 runs | | 19 | 50 s | **$0.30** |

<!-- factory-report-summary {"issue": 68, "folder": "issue-68-2026-12-27", "title": "Change the password field label on the login page", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/68", "pr": 69, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/69", "outcome": "Not planned", "risk": "high", "rounds": 1, "started": "2026-12-27T19:33:18+00:00", "finished": "2026-12-27T19:36:06+00:00", "cost": 0.303, "has_report": true} -->
