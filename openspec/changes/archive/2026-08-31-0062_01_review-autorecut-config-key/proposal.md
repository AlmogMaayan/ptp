# Add `review.autoRecutOnBudgetExceeded` config key

## Why

`/ptp:full`'s plan-convergence gate always STOPs an entire run when one slice's plan review halts
on `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET EXCEEDED`, requiring the user to manually
run `/ptp:plan-multiple <id>` and re-invoke `/ptp:full`. `0062_02` will teach the gate to re-cut that
slice itself, but only when the user opts in. This slice lands the opt-in switch: the config key,
its writer, and the forgiving reader that resolves it — no gate behavior changes yet.

## What Changes

- **README §Configuration** gains one row: `review.autoRecutOnBudgetExceeded` | boolean | `false` |
  same table position as the other `review.*` keys.
- **`skills/ptp-config/SKILL.md`** gains a `boolean`-kind registry entry (the registry's first
  boolean parameter — `codex.mode`/`telemetry.mode`/`parallel.mode` are two-value enums, not JSON
  booleans) with its own step-4 value-selection subsection (`AskUserQuestion` offering `on (true)` /
  `off (false)`, written as a JSON boolean, never a string), its step-3 malformed-parent STOP row
  (shares the existing `review` parent with `review.maxIterations`/`review.minSeverity`), and its
  step-6 error-table + hard-rule rows.
- **`skills/ptp-full/SKILL.md`** gains a `review.autoRecutOnBudgetExceeded` resolution subsection in
  its existing *Precondition* section, resolved once up front alongside `codex.mode`, mirroring
  `ptp-codex-mode`'s forgiving-reader posture over the same `ptp-workspace` layered-config contract:
  missing file, missing key, wrong type, or parse error all leave the prior layer's value, defaulting
  to `false` when no layer supplies a valid boolean. `/ptp:full-plan` needs no separate resolution
  section — it is owned by `ptp-full` per that skill's front-matter ownership declaration, so one
  resolution site covers both commands.
- This slice makes **no behavioral change**: the resolved value is read into nothing yet. `0062_02`
  consumes it.

## Build state

RED — the README row, the `ptp-config` boolean subsection, and the `ptp-full` resolution subsection
all describe an auto-re-cut behavior that does not exist yet (Phase A step 3 still treats both budget
states as non-green and stops unconditionally) until `0062_02_review-autorecut-auto-recut-gate` lands.
This is a documentation-then-behavior split, not a defect: the config key and its reader are real and
correct on their own, and resolving to `false` (or to `true` with the behavior not yet wired) changes
nothing observable, but the *prose* describing what `true` does is forward-referencing. Ships as a
contiguous group with `0062_02`.

## Context

Part of splitting "add `review.autoRecutOnBudgetExceeded`" into slices `0062_01_review-autorecut-config-key`,
`0062_02_review-autorecut-auto-recut-gate`. This slice has no dependencies. `0062_02` depends on
this slice for the key name, its default, and the resolution subsection it reads.
