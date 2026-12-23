# #36: Settings Page Information Revamp

[Issue #36](https://github.com/yasirpucit/task-manager-frontend/issues/36) · [PR #37](https://github.com/yasirpucit/task-manager-frontend/pull/37)

| | |
|---|---|
| Outcome | Merged |
| Risk | medium |
| Review rounds | 1 |
| Started | 21 Dec 2026, 10:23 (Asia/Qatar) |
| Finished | 21 Dec 2026, 10:33 (Asia/Qatar) |
| Total time | 9 min 58 s |
| Cost | $0.72, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 21 Dec 2026, 10:23 | intake | – | needs_human: 4 questions | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50750736780) |
| 21 Dec 2026, 10:27 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50751236565) |
| 21 Dec 2026, 10:30 | build (new) | – | done, 2 files, +190/-36 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50751368616) |
| 21 Dec 2026, 10:32 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50751880794) |
| 21 Dec 2026, 10:33 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50751880794) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 21 Dec 2026, 10:23 | needs_human | low | 4 | no |
| 21 Dec 2026, 10:27 | ready | low | 0 | no |

**Questions asked:**

- 21 Dec 2026, 10:23: Which user fields should the page show? Please list them, for example name, email, role, status, created date, last login. I can only use fields that already exist in the User type.
- 21 Dec 2026, 10:23: What layout do you want? Options: (a) a profile header card with avatar initials, name and role/status badges, plus a grid of detail cards; (b) a single card with labelled rows and icons; (c) other.
- 21 Dec 2026, 10:23: Should the page stay read-only, or do you also want to edit the information (for example name or password)?
- 21 Dec 2026, 10:23: Should the existing loading skeleton and error state stay as they are, with only the loaded view restyled?

**Reason (ready):** The human answered all questions. The fields are name, email, status and createdAt, with no password. The layout is option (a), the page stays read-only, and the loading and error states stay as they are. The change is confined to `src/pages/Settings.tsx` and its test. All fields already exist on the `User` type.

<details><summary>Final spec (21 Dec 2026, 10:27)</summary>

#### Goal
Restyle the user-information area of the Settings page as a profile header card plus a grid of detail cards that show name, email, role, status and member-since date. It stays read-only.

#### Acceptance criteria
1. The profile header card shows the avatar with initials, the name, the email, and badges for role and status. Role and status use `UserRole` and `UserStatus` from `@/constants/enum`. Status is displayed capitalised ("Active" or "Inactive"), and the Active badge uses the `success` token.
2. Below the header, "Account details" is a responsive grid of separate detail cards (1 column on mobile, 2 columns from `md`). Each card has a small lucide icon marked `aria-hidden`, a label, and a value. The cards are Name, Email, Role, Status and Member since.
3. "Member since" shows `createdAt` formatted as a readable date, for example "January 1, 2026". If `createdAt` is missing or invalid, it shows "—" and never "Invalid Date".
4. Any missing value shows "—".
5. The Email card keeps the "Copy email" icon button and its copy and toast behaviour. The button is hidden when there is no email.
6. The password is never shown. No edit controls are added. The Appearance and Session cards and the logout flow are unchanged.
7. The loading skeleton (`role=status`, "Loading account details") stays. Update its placeholders only if needed so the layout does not jump. No new API calls are made.
8. The labels "Name", "Email" and "Role" stay as accessible text, so the existing tests keep passing. Labels remain in a `dl`/`dt`/`dd` structure or something equally accessible.

#### Plan
- `src/pages/Settings.tsx`:
  - Add `formatStatus` and `getStatusBadgeClass` helpers, plus a `formatDate` helper that is null-safe and guards against an invalid date.
  - Add a small local `DetailCard` component with props `icon`, `label` and `children`. Build it with `cn()` and Tailwind (a bordered, rounded, muted-background box).
  - Add the status badge to the header card.
  - Replace the plain `dl` grid with `DetailCard`s for Name, Email (with the copy button), Role, Status and Member since.
  - Use existing lucide icons such as `User`, `Mail`, `Shield`, `CircleCheck` and `CalendarDays`.
  - Do not edit `src/components/ui/`.
- Do not change `src/api/` or `src/types/`.

#### Tests to add or update
Update `src/pages/__tests__/Settings.test.tsx`:
- The status badge and the "Status" label render for an active user and an inactive user.
- "Member since" shows the formatted date for a valid `createdAt`. It shows "—" for an invalid or missing `createdAt`.
- All five detail labels are present.
- The password is not rendered.
- The copy-email, loading-skeleton and logout tests still pass.

#### Out of scope
- Editing the profile or password.
- Showing `updatedAt` or `_id`.
- Any API or type changes.
- Changes to the Appearance or Session cards.
- Changes to other pages.

</details>

## Round 1

**Build (new), 21 Dec 2026, 10:30:** done, 2 files, +190/-36 · Restyle Settings account info as profile and detail cards  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

I restyled the account information on the Settings page. It is now a profile header card with a grid of detail cards below it, and it is still read-only. `bash scripts/checks.sh` passes (lint, typecheck, 96 tests, build).

**What changed** (only `src/pages/Settings.tsx` and its test):
- **Header card:** shows the initials avatar, name and email, plus two badges: role and status. Status reads "Active" or "Inactive", and the Active badge uses the `success` colour. Role and status values come from `UserRole` and `UserStatus` in `@/constants/enum`.
- **"Account details":** five separate cards for Name, Email, Role, Status and Member since. They sit in one column on mobile and two columns from `md` up. Each card has a small icon hidden from screen readers, a label and a value. I added a small local `DetailCard` component for this, built with `cn()` and Tailwind.
- **Labels and values:** they are still `dt`/`dd` pairs inside a `dl`, so screen readers read them as before.
- **Member since:** shows the join date in a readable form, for example "January 15, 2026". If the date is missing or invalid it shows "—", never "Invalid Date". Any other missing value also shows "—".
- **Email card:** keeps the "Copy email" button with the same copy and toast behaviour. The button is hidden when there is no email.
- **Loading skeleton:** the placeholders now match the new layout (five boxes and two badges) so the page doesn't jump when data arrives. Its label and role are unchanged.
- **Unchanged:** the password is never shown, there are no edit controls and no new API calls. The Appearance and Session cards and the logout flow are untouched. I removed the old `FieldLabel` helper because nothing uses it now.

**Tests** in `src/pages/__tests__/Settings.test.tsx`:
- New tests cover:
  - all five labels rendering as `dt` with a matching `dd`;
  - the status badge and value for an active user and an inactive user, including the success colour on Active;
  - the formatted join date, and "—" when the date is invalid or missing;
  - "—" for missing values, with the copy button hidden;
  - the password never being rendered.
- I changed the sample user's `createdAt` from midnight UTC on Jan 1 to midday UTC on Jan 15. At midnight UTC the date would show as December 31 in timezones behind UTC, which would make the test fail depending on where it runs.
- All the existing tests pass unchanged.

</details>

**Checks, 21 Dec 2026, 10:32:** checks passed

### Review (21 Dec 2026, 10:33)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

I found no problems in the diff, and it meets every acceptance criterion in the spec.

- **Header card (AC1):** The role badge and the new status badge sit in a flex container. The Active badge uses `bg-success text-success-foreground`, and both tokens exist in `tailwind.config.ts` and `src/index.css`. Status shows as "Active" or "Inactive" through `formatStatus`, using the `UserStatus` enum.
- **Detail cards (AC2):** There are five `DetailCard`s in a `grid-cols-1 md:grid-cols-2` grid. Each has an `aria-hidden` icon, a `dt` label and a `dd` value, so the structure stays accessible (AC8).
- **Dates and missing values (AC3, AC4):** `formatDate` returns "—" for a missing or invalid `createdAt`, so "Invalid Date" can't appear. The other fields fall back to "—".
- **Copy button (AC5):** It is unchanged and still hidden when there is no email.
- **Scope (AC6, AC7):** There are no new API calls, no password and no edit controls. The Appearance and Session cards are untouched. The skeleton now has two header badges and five card placeholders, so the layout shouldn't jump.
- **Tests:** The new tests cover each case the spec lists. The spec also asked that the existing copy-email, loading-skeleton and logout tests still pass. I couldn't run the suite (this role is read-only), so I didn't confirm that. The sample `createdAt` moved to midday UTC to avoid timezone flakiness, which is reasonable.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk medium, action `human`

The Settings page now shows a profile header with role and status badges, plus five detail cards. The code reviewer passed it and found no blockers. The security and tests reviewers were skipped for this risk level. The change is confined to Settings.tsx and its test, and it uses no new APIs or packages. The diff is 226 changed lines, which is in the medium band (200-400) even though the spec scored it low. The reviewer couldn't run the suite, so the existing tests are unconfirmed, and CI should check them.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 21 Dec 2026, 10:23 | intake | claude-sonnet-5-5 | 4 | 7 s | $0.04 |
| 21 Dec 2026, 10:27 | intake | claude-sonnet-5-5 | 8 | 15 s | $0.05 |
| 21 Dec 2026, 10:30 | build (new) | claude-opus-5-5 | 22 | 1 min 47 s | $0.51 |
| 21 Dec 2026, 10:33 | reviewer: code | claude-sonnet-5-5 | 5 | 9 s | $0.07 |
| 21 Dec 2026, 10:33 | approver | claude-sonnet-5-5 | 7 | 5 s | $0.05 |
| **Total** | 5 runs | | 46 | 2 min 23 s | **$0.72** |

<!-- factory-report-summary {"issue": 36, "folder": "issue-36-2026-12-21", "title": "Settings Page Information Revamp", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/36", "pr": 37, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/37", "outcome": "Merged", "risk": "medium", "rounds": 1, "started": "2026-12-21T07:23:43+00:00", "finished": "2026-12-21T07:33:41+00:00", "cost": 0.7199, "has_report": true} -->
