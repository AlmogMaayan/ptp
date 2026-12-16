# Teach `/ptp:full`'s plan-convergence gate to auto re-cut on budget exceeded

## Why

Today, when any slice's plan review halts on `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET
EXCEEDED`, `/ptp:full`'s plan-convergence gate STOPs the entire run and tells the user to run
`/ptp:plan-multiple <that-slice-id>` themselves before re-running `/ptp:full`. `0062_01` landed the
`review.autoRecutOnBudgetExceeded` config key and its reader; this slice makes the gate act on it —
when the key resolves `true`, the gate re-cuts the offending slice itself, splices its children into
the slice set in the parent's place, plan-reviews each child, and re-applies the gate — automatically,
without a second user invocation.

## What Changes

- **`skills/ptp-full/SKILL.md`** gains a new subsection, *Auto re-cut on budget exceeded*, inserted
  into Phase A step 3 right after the existing gate rule and its two path-specific paragraphs:
  - **Trigger:** a slice's terminal state is exactly `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT
    BUDGET EXCEEDED` (never any other non-green state — `ITERATION CAP REACHED` and `PHASE 2
    ITERATION CAP REACHED` still STOP unconditionally, exactly as today) **and**
    `review.autoRecutOnBudgetExceeded` resolves `true`.
  - **Action:** invoke `/ptp:plan-multiple <that-slice-id>` (re-cut mode), take its step-6 report
    verbatim (children ids/scopes/dependencies, and where `prd.md`/`brainstorm.md`/`analysis.md`
    landed), splice the children into the slice set at the parent's position in ascending story order
    (`ptp-change-selector` §4b — children inherit the parent's position), plan-review each new child
    (`ptp:review-plan-full`), and re-apply the gate over the updated set.
  - **Scope decision, stated precisely:** this setting covers **only** a plan-review budget halt. A
    slice's own `/ptp:plan` returning `NEEDS SPLIT` (Phase A step 1's existing handling) is
    **unaffected** — that already reports as a success requiring a manual `/ptp:plan-multiple <id>`,
    and an auto-triggered re-cut child that itself returns `NEEDS SPLIT` during its own `/ptp:plan` is
    treated as hitting that lineage's recursion cap immediately (see below), never auto-chained
    further.
  - **Recursion safety:** two caps, evaluated before each auto re-cut. **Per-lineage depth cap = 2**
    (an original slice is depth 0; its auto re-cut children are depth 1; a depth-1 child's own auto
    re-cut children are depth 2; a depth-2 slice halting again would need depth 3 and instead falls
    back to STOP for that lineage). **Total growth cap** = the epic's total slice count after
    splicing may never exceed `max(originalCount * 3, originalCount + 2)`, where `originalCount` is
    the slice count Beat 2's decomposition originally produced; an auto re-cut that would cross this
    cap is refused and that lineage falls back to STOP instead. Either cap hit reports the cap and the
    lineage plainly and recommends the manual command, exactly as an un-recut budget halt does today.
  - **Both gate paths, one content.** The auto-recut step runs identically on the serial and parallel
    paths — on serial it splices the children into the walk in the parent's place and continues the
    walk through them before any later original slice; on parallel it runs after the post-join
    cross-slice recheck, over every non-green slice in the joined set, and the join/recheck/gate cycle
    repeats until every remaining slice is green, a non-budget non-green slice blocks the gate, or a
    cap is hit. Same trigger, same splice rule, same caps, same report content either way.
  - **`ptp-full-apply`'s apply-convergence gate is untouched.** This setting is read only in Phase A;
    Phase B's gate (keyed on `terminalState === 'BOTH_PHASES_DONE'` for code review) reads no config
    and is not consulted here.
- **Terminal report** gains an *Auto re-cut slices* section, populated whenever any auto re-cut ran
  (on both the STOP-report and ran-to-completion paths): parent id, children ids + scopes, and moved
  artifact locations, relayed verbatim from each triggering `plan-multiple` re-cut's own step-6
  report — never silent.
- **Hard rules** gains one line stating the trigger/scope/cap contract so it is not only in the prose
  above.

## Context

Part of splitting "add `review.autoRecutOnBudgetExceeded`" into slices `0062_01_review-autorecut-config-key`,
`0062_02_review-autorecut-auto-recut-gate`. This slice depends on `0062_01_review-autorecut-config-key`
for the resolved config value and its default.

## Build state

GREEN — this slice completes the behavior `0062_01` documented in advance; together the two slices
ship one working feature.
