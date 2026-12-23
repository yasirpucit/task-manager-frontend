# #30: Login Page Image Updation

[Issue #30](https://github.com/yasirpucit/task-manager-frontend/issues/30) · [PR #31](https://github.com/yasirpucit/task-manager-frontend/pull/31)

| | |
|---|---|
| Outcome | Merged |
| Risk | high |
| Review rounds | 1 |
| Started | 20 Dec 2026, 11:17 (Asia/Qatar) |
| Finished | 20 Dec 2026, 11:27 (Asia/Qatar) |
| Total time | 10 min 26 s |
| Cost | $0.57, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 20 Dec 2026, 11:17 | intake | – | needs_human: 4 questions | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50600862938) |
| 20 Dec 2026, 11:24 | intake | – | ready (risk high) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50601452600) |
| 20 Dec 2026, 11:25 | build (new) | – | done, 2 files, +38/-8 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50601556171) |
| 20 Dec 2026, 11:26 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50601705565) |
| 20 Dec 2026, 11:27 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/50601705565) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 20 Dec 2026, 11:17 | needs_human | high | 4 | no |
| 20 Dec 2026, 11:24 | ready | high | 0 | no |

**Questions asked:**

- 20 Dec 2026, 11:17: Can you commit the image file yourself (for example `public/images/login-side.jpg`, at least 1600px tall, from a licence-free source such as Unsplash)? Or should the builder use a different approach, such as an inline SVG illustration?
- 20 Dec 2026, 11:17: Should the gradient and dark overlay stay on top of the image so the white text stays readable? Options: (a) keep only the bottom dark gradient, (b) keep the full primary-colour tint, (c) no overlay.
- 20 Dec 2026, 11:17: What alt text do you want for the image? Or should it be decorative (`alt=""`)?
- 20 Dec 2026, 11:17: What should the image show? For example: a team planning on a board, a checklist on a desk, or an abstract workspace.

**Reason (ready):** The human committed the image at `public/login_page.jpg`. It shows a person using a login form on a laptop, so it fits the project. The change is presentational and confined to the left panel of `Login.tsx`. Risk is `high` only because `Login.tsx` is on the high-risk list. No auth logic is touched. The image looks low-resolution (about 612x408), which may look soft on large screens. I chose defaults for the open questions the human didn't answer: decorative alt text and keeping the bottom dark gradient.

<details><summary>Final spec (20 Dec 2026, 11:24)</summary>

#### Goal
Show the real photo `public/login_page.jpg` as the full-bleed background of the left brand panel on the login page, instead of the flat gradient.

#### Acceptance criteria
1. On viewports >= lg (1024px), the left panel of `/login` renders an `<img>` with `src="/login_page.jpg"`.
2. The image fills the same area the coloured panel used (the whole left grid column, full height), using `absolute inset-0 h-full w-full object-cover`, so it is not stretched or distorted.
3. The image is decorative, so it has `alt=""` and `aria-hidden="true"`.
4. The bottom dark gradient overlay (`from-black/70 to-transparent`) stays on top of the image. The "TaskManager" logo and the tagline stay visible and readable on top of it.
5. The full-panel primary-colour gradient is removed, so the photo shows in its natural colours.
6. The panel stays hidden below lg, and the form column and login behaviour are unchanged.

#### Plan
- `src/pages/Login.tsx` (lines ~53-60): replace the comment and the `bg-gradient-to-br from-primary to-primary/60` div with `<img src="/login_page.jpg" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />`. Keep the bottom overlay div and the brand text block as they are. The overlay must come after the img in the DOM, and the text must stay `relative`, so both render above the image.
- Do not touch the image file, auth logic, or any other file.

#### Tests to add or update
- Add or update `src/pages/__tests__/Login.test.tsx`, following the pattern in `Tasks.test.tsx`. Render Login inside a router with the auth context mocked. Assert that an `img` element with `src` ending `/login_page.jpg` exists (query with `container.querySelector('img[src="/login_page.jpg"]')`, because decorative images have no role). Also assert that the "TaskManager" text and the tagline are still rendered.
- Check that existing login tests still pass.
- E2E smoke: no new page or route, so no change.

#### Out of scope
- Replacing or optimising the image, or generating higher-resolution or responsive variants (`srcset`). The current file looks about 612x408 and may appear soft on large screens. The human can swap in a bigger file at the same path.
- Showing the image below lg.
- Changes to Signup, auth logic, or routing.
- Any changes to `public/`.

</details>

## Round 1

**Build (new), 20 Dec 2026, 11:25:** done, 2 files, +38/-8 · Show login photo in the login page brand panel  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

The left brand panel on the login page now shows the committed photo instead of the flat colour gradient. All checks pass.

**Change in `src/pages/Login.tsx`:** I replaced the primary-colour gradient with `<img src="/login_page.jpg" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />`. The photo fills the same area the colour did, keeps its proportions and shows in its natural colours. Because it's decorative, screen readers skip it. The rest of the panel is unchanged:
- The dark gradient at the bottom still sits on top of the photo, so the white "TaskManager" logo and tagline stay readable.
- The panel is still hidden on screens narrower than 1024px.
- The form and the login behaviour are untouched.

**Test in `src/pages/__tests__/Login.test.tsx`:** I added one test, replacing the old placeholder comment. It checks that the photo is rendered with the right attributes and classes, that the panel is still hidden below 1024px, and that the colour gradient is gone. It also checks that the dark gradient comes after the photo so it draws on top, and that the logo and tagline are still in the panel.

**Checks:** `scripts/checks.sh` passed: lint, typecheck, all 80 tests and the build. The build printed a warning that one chunk is over 500 kB; it doesn't come from this change.

**Image quality:** the file in `public/` is only about 612×408 pixels, so it may look soft on large screens, which works against the "attractive resolution" goal in the ticket. Changing the image was out of scope. A larger file saved as `public/login_page.jpg` will be used with no code change.

</details>

**Checks, 20 Dec 2026, 11:26:** checks passed

### Review (20 Dec 2026, 11:27)

Routing: code (sonnet), tests (sonnet), security (sonnet); skipped: none (risk high)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | yes | sonnet | success |
| tests | yes | sonnet | success |

<details><summary>Findings: code</summary>

I checked the diff against all six acceptance criteria and found no issues.

- **Criteria 1–2:** `Login.tsx` now renders `<img src="/login_page.jpg" … className="absolute inset-0 h-full w-full object-cover">` in the left panel. The file exists at `public/login_page.jpg`.
- **Criterion 3:** The image has `alt=""` and `aria-hidden="true"`.
- **Criteria 4–5:** The primary-colour gradient div is gone. The dark overlay still follows the image in the DOM. The text block is `relative` (line 65), so it renders above the image. The tagline text in the test matches line 71.
- **Criterion 6:** The panel keeps `hidden … lg:flex`, and no auth or form code changed.
- **Scope:** The only files touched are `Login.tsx` and its test. The test replaces the old placeholder comment and covers the image attributes, the overlay order, the hidden-below-lg classes and the brand text.

I did not run the tests.

VERDICT: pass

</details>
<details><summary>Findings: security</summary>

The diff changes one `<img>` and one test. It loads a local static asset, `/login_page.jpg`, so no external domain is involved. It adds no dependencies, secrets, or token handling, and no auth logic, routing, or config changes.

`Login.tsx` is on the high-risk list, but the edit is confined to the presentational brand panel. The image file itself is not in the diff, and the spec says it was already committed under `public/`.

No findings.

SECURITY: clean

</details>
<details><summary>Findings: tests</summary>

I reviewed the diff against the spec. The test suite passed: 9 files, 80 tests, exit code 0. I couldn't confirm the tagline wording the new test asserts, because `Login.tsx` was outside the files I read. The suite passing suggests it matches.

| Criterion | Test | Covered |
|---|---|---|
| 1. `<img src="/login_page.jpg">` in the left panel at lg and up | "shows the decorative photo in the brand panel under the overlay and text" (`querySelector('img[src="/login_page.jpg"]')`) | yes |
| 2. Image fills the panel with `absolute inset-0 h-full w-full object-cover` | Same test (`toHaveClass`) | yes |
| 3. `alt=""` and `aria-hidden="true"` | Same test | yes |
| 4. Dark overlay stays after the image, and the logo and tagline stay rendered | Same test (`compareDocumentPosition`, `toHaveTextContent`) | yes |
| 5. Primary-colour gradient removed | Same test (`.from-primary` is null) | yes |
| 6. Panel hidden below lg, with form and login behaviour unchanged | Same test (`hidden lg:flex`). The 11 existing Login tests still pass. | yes |

Findings:
- [nit] `src/pages/__tests__/Login.test.tsx:41-47` and `:55-56` - The test asserts Tailwind class names, which is brittle and not user-visible. The spec explicitly asks for these classes and has no role-based way to query a decorative image, so this is acceptable. If the classes change later, the test needs updating along with them.
- [nit] `src/pages/__tests__/Login.test.tsx:34-66` - One test covers six criteria. A failure would not show which criterion broke. Splitting it would make failures easier to read.
- [nit] `src/pages/__tests__/Login.test.tsx:57` - The overlay check does not verify the text block is `relative`, so "text stays above the image" is only partly proven. It does check that the text is present.
- No tests were skipped or weakened. The earlier placeholder comment was replaced by the real test. The suite makes no real backend calls, and I saw no sign of a skipped or weakened test in the output.

TESTS: pass

</details>

**Approver** (opus): `approve`, risk high, action `human`

Approved. On the login page, the left brand panel's primary-colour gradient is replaced with the existing image `public/login_page.jpg` (`alt=""`, `aria-hidden`, `object-cover`). The dark overlay and the brand text still sit on top of the photo. The change is 46 lines in Login.tsx and its test. It adds no packages and doesn't touch auth, routing or the API. All three reviewers passed it: code passed, security was clean and the full test suite passed (80 of 80). The only remarks are test-style nits, and a new test covers each acceptance criterion. Risk is high only because Login.tsx is on the high-risk path list, even though the edit is purely visual. Known limit, already out of scope in the spec: the image is about 612x408, so it may look soft on large screens.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 20 Dec 2026, 11:17 | intake | claude-sonnet-5-5 | 6 | 9 s | $0.05 |
| 20 Dec 2026, 11:24 | intake | claude-sonnet-5-5 | 7 | 14 s | $0.03 |
| 20 Dec 2026, 11:25 | build (new) | claude-opus-5-5 | 10 | 40 s | $0.24 |
| 20 Dec 2026, 11:27 | reviewer: code | claude-sonnet-5-5 | 5 | 5 s | $0.05 |
| 20 Dec 2026, 11:27 | reviewer: security | claude-sonnet-5-5 | 3 | 3 s | $0.03 |
| 20 Dec 2026, 11:27 | reviewer: tests | claude-sonnet-5-5 | 4 | 8 s | $0.05 |
| 20 Dec 2026, 11:27 | approver | claude-opus-5-5 | 9 | 8 s | $0.12 |
| **Total** | 7 runs | | 44 | 1 min 28 s | **$0.57** |

<!-- factory-report-summary {"issue": 30, "folder": "issue-30-2026-12-20", "title": "Login Page Image Updation", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/30", "pr": 31, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/31", "outcome": "Merged", "risk": "high", "rounds": 1, "started": "2026-12-20T08:17:25+00:00", "finished": "2026-12-20T08:27:51+00:00", "cost": 0.5704, "has_report": true} -->
