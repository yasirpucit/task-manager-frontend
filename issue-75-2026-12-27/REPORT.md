# #75: Dashboard Bar Chart Update

[Issue #75](https://github.com/yasirpucit/task-manager-frontend/issues/75) · [PR #76](https://github.com/yasirpucit/task-manager-frontend/pull/76)

| | |
|---|---|
| Outcome | Not planned |
| Risk | low |
| Review rounds | 1 |
| Started | 27 Dec 2026, 23:39 (Asia/Qatar) |
| Finished | 27 Dec 2026, 23:46 (Asia/Qatar) |
| Total time | 6 min 53 s |
| Cost | $0.42, estimated API-equivalent cost (not billed on the Pro plan) |

## Timeline (Asia/Qatar)

| Time | Stage | Round | Result | Run |
|---|---|---|---|---|
| 27 Dec 2026, 23:39 | intake | – | needs_human: 5 questions | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52168239542) |
| 27 Dec 2026, 23:42 | intake | – | ready (risk low) | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52168542029) |
| 27 Dec 2026, 23:44 | build (new) | – | done, 2 files, +100/-7 | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52168628521) |
| 27 Dec 2026, 23:45 | gate | 1 | checks passed | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52168878462) |
| 27 Dec 2026, 23:46 | review | 1 | approve -> human | [run](https://github.com/yasirpucit/task-manager-frontend/actions/runs/52168878462) |

## Intake

| Time | Decision | Risk | Questions | Rescoped |
|---|---|---|---|---|
| 27 Dec 2026, 23:39 | needs_human | low | 5 | no |
| 27 Dec 2026, 23:42 | ready | low | 0 | no |

**Questions asked:**

- 27 Dec 2026, 23:39: What bothers you about the current chart? Pick any: (a) colours, (b) bar shape/size, (c) axis labels/grid, (d) tooltip, (e) no value labels on bars, (f) empty or loading state, (g) something else.
- 27 Dec 2026, 23:39: Should bars show their count on top (value labels)? Yes or no?
- 27 Dec 2026, 23:39: Should bars have rounded corners and a subtle animation? Yes or no?
- 27 Dec 2026, 23:39: Should the colours stay tied to task status (same colours as the status badges elsewhere), or can I choose a new palette?
- 27 Dec 2026, 23:39: Do you want the chart type to stay a vertical bar chart, or switch to horizontal bars?

**Reason (ready):** The requester delegated the design choice ("improve it the way you want"). The spec fixes concrete, testable improvements to the existing chart in Dashboard.tsx. It is one file with no new packages, so risk is low.

<details><summary>Final spec (27 Dec 2026, 23:42)</summary>

#### Goal
Make the Task Distribution bar chart on the Dashboard clearer and more polished by adding value labels, rounded bars, a hover highlight and better spacing. It stays a vertical chart with the status colours.

#### Acceptance criteria
1. Each bar shows its task count above it, including a `0` for statuses with no tasks. The chart still sets `role="img"`, and its aria-label is unchanged.
2. The bars have rounded top corners only (`radius={[6, 6, 0, 0]}`), a capped width (`maxBarSize` of about 56) and a gap between bars (`barCategoryGap`).
3. Bars keep their status colours via `--color-<status>`. These match the existing status colour meaning in light and dark mode.
4. Hovering a bar shows a light highlight band (a `cursor` fill using a muted token) instead of `cursor={false}`. The tooltip still shows the status label and "Tasks <count>".
5. The Y axis stays whole numbers only. The chart margins are adjusted so the value labels and axis ticks are not clipped, and the Y axis has a `width` of about 32 in place of the `left: -20` hack.
6. The grid lines are dashed and subtle (`strokeDasharray="3 3"`, horizontal only).
7. The chart animates on load (Recharts default animation, about 600–800 ms). Animation must not break tests.
8. The empty state ("No tasks to display") and the loading skeleton are unchanged.
9. Below the chart, add a small legend row with a colour dot and the label for each status. Use `ChartLegend` and `ChartLegendContent` if they already exist in `@/components/ui/chart`. Otherwise use simple markup built from `DISTRIBUTION_CHART_CONFIG`.

#### Plan
- `src/pages/Dashboard.tsx` (the chart card, about lines 469–533 and the imports):
  - Import `LabelList` from `recharts`.
  - Add `<LabelList dataKey="count" position="top" className="fill-foreground text-xs font-medium" />` inside `<Bar>`.
  - Change `radius`, `maxBarSize`, `barCategoryGap`, `cursor`, `CartesianGrid` and the axis and margin props as listed above.
  - Add the legend.
- Reuse the existing `ChartContainer` config and colours. Don't edit `src/components/ui/chart.tsx` unless the legend component is missing. Add no packages.

#### Tests to add or update
- Update `src/pages/__tests__/Dashboard.test.tsx`, following the existing mocking pattern. Mock `@/api/*` and render the page with `<Toaster />`.
- Assert the chart region's aria-label still lists all four statuses with their counts.
- Assert the legend shows all four status labels.
- Assert the empty state still renders when there are no tasks.
- jsdom has no layout, so the Recharts SVG may not render. If the existing tests already mock `ResponsiveContainer` or `ChartContainer`, follow that. Don't add brittle SVG assertions. Cover the value labels only if the existing test setup can render them.

#### Out of scope
- Switching to horizontal bars.
- Changing the palette or status colours.
- Changes to the other dashboard cards, to the API or to types.
- Adding packages or touching `src/components/ui/` beyond what's needed for the legend.

</details>

## Round 1

**Build (new), 27 Dec 2026, 23:44:** done, 2 files, +100/-7 · Polish the Task Distribution bar chart on the Dashboard  
Checks in the agent session: passed.
<details><summary>Build summary</summary>

I updated the Task Distribution bar chart on the Dashboard. All checks pass: lint, typecheck, 149 tests and the build. The changes are in `src/pages/Dashboard.tsx`.

**Chart changes**
- **Count labels:** each bar shows its task count above it, including `0`.
- **Bar shape:** bars have rounded top corners only, a maximum width of 56, and a 20% gap between bars.
- **Colours:** bars keep their status colours through `--color-<status>`.
- **Hover:** hovering a bar shows a light highlight band (the `muted` colour at 60% opacity) instead of no highlight. The tooltip still shows the status and "Tasks <count>".
- **Grid and axes:** grid lines are dashed and horizontal only. The Y axis still shows whole numbers only and now has a width of 32 instead of the `left: -20` margin workaround. A top margin of 24 keeps the count labels from being cut off.
- **Animation:** the bars animate in over 700 ms.
- **Unchanged:** the chart's `role="img"` and aria-label, the empty state ("No tasks to display") and the loading skeleton.

**Legend**
A new legend row below the chart shows a colour dot and label for each status, in order. It is a plain list (labelled "Chart legend") built from `DISTRIBUTION_CHART_CONFIG`. I didn't use the existing `ChartLegend`/`ChartLegendContent`: the chart has a single bar series, so the standard legend would show one "Tasks" entry, not one per status. The legend sits outside the chart element so screen readers can still read it. It isn't shown when there are no tasks.

**Tests** (in `src/pages/__tests__/Dashboard.test.tsx`)
- The chart's aria-label still lists all four statuses with their counts, and the legend shows all four labels in order.
- With no tasks, the empty state appears and the legend does not.
- The existing tooltip and empty-state tests still pass with the animation on.
- The count labels above the bars are not tested. The chart library only draws them after the animation finishes, so checking for them in the test environment would be unreliable.

</details>

**Checks, 27 Dec 2026, 23:45:** checks passed

### Review (27 Dec 2026, 23:46)

Routing: code (sonnet); skipped: tests, security (risk low)

| Reviewer | Ran | Model | Outcome |
|---|---|---|---|
| code | yes | sonnet | success |
| security | skipped | – | skipped |
| tests | skipped | – | skipped |

<details><summary>Findings: code</summary>

I found no blockers. The change meets all nine acceptance criteria. I read the diff against the spec and checked the surrounding code in `Dashboard.tsx` and `chart.tsx`. I did not run the tests, lint or typecheck.

- **Value labels (1):** `LabelList` is added with `dataKey="count"`, so a status with no tasks shows `0`. The `role="img"` and aria-label are untouched.
- **Bar shape (2):** `radius={[6, 6, 0, 0]}`, `maxBarSize={56}` and `barCategoryGap="20%"` are set.
- **Colours (3):** The `--color-<status>` fills are unchanged.
- **Hover highlight (4):** `cursor` is now a muted fill, and the tooltip is unchanged.
- **Axis and margins (5):** The Y axis has `width={32}`, `allowDecimals={false}` is kept, and the `left: -20` hack is gone. The new top margin of 24 leaves room for the labels.
- **Grid and animation (6, 7):** The grid is dashed and horizontal only. `animationDuration={700}` sets the animation.
- **Empty and loading states (8):** The empty state and the loading skeleton are unchanged.
- **Legend (9):** The legend only renders when `showChart` is true.
- **Tests:** The new tests cover the aria-label, the legend labels and the empty state. They avoid SVG assertions, as the spec asked.

[nit] src/pages/Dashboard.tsx:561 - The spec says to use `ChartLegend` and `ChartLegendContent` if they exist, and both do. The diff builds custom markup, and the comment explains why: a single `<Bar>` would give only one legend entry. This is a reasonable deviation. Optionally, mention it in the PR description.

VERDICT: pass

</details>

**Approver** (sonnet): `approve`, risk low, action `human`

The Dashboard bar chart change touches one page and its test file, with 107 changed lines and no new packages or API changes. The code reviewer found no blockers and says all 9 acceptance criteria are met. The one nit is a custom legend used instead of ChartLegend, and the reviewer judged it reasonable. The security and tests reviewers were skipped for low risk.


## Agent usage

Cost is the estimated API-equivalent cost (not billed on the Pro plan).

| Time | Run | Model | Turns | Duration | Cost |
|---|---|---|---|---|---|
| 27 Dec 2026, 23:39 | intake | claude-sonnet-5-5 | 4 | 8 s | $0.02 |
| 27 Dec 2026, 23:42 | intake | claude-sonnet-5-5 | 8 | 16 s | $0.04 |
| 27 Dec 2026, 23:44 | build (new) | claude-opus-5-5 | 14 | 1 min 6 s | $0.30 |
| 27 Dec 2026, 23:46 | reviewer: code | claude-sonnet-5-5 | 5 | 9 s | $0.04 |
| 27 Dec 2026, 23:46 | approver | claude-sonnet-5-5 | 7 | 4 s | $0.02 |
| **Total** | 5 runs | | 38 | 1 min 42 s | **$0.42** |

<!-- factory-report-summary {"issue": 75, "folder": "issue-75-2026-12-27", "title": "Dashboard Bar Chart Update", "url": "https://github.com/yasirpucit/task-manager-frontend/issues/75", "pr": 76, "pr_url": "https://github.com/yasirpucit/task-manager-frontend/pull/76", "outcome": "Not planned", "risk": "low", "rounds": 1, "started": "2026-12-27T20:39:46+00:00", "finished": "2026-12-27T20:46:39+00:00", "cost": 0.4203, "has_report": true} -->
