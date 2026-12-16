# Make plans testability-legible and refresh the dead effort round-down signal

## Why

`0064_01` landed the `tdd` key and `0064_02` made apply enforce it. But nothing makes a **plan** state
its own testability, and `commands/effort.md`'s round-down signal keys on "fine-grained TDD steps" that
`ptp-writing-plans` structurally forbids — dead logic. This slice gives every checkbox a legible
testability shape, lets `review-plan` flag its absence, and replaces the dead effort signal with a live
one.

## What Changes

- **`skills/ptp-writing-plans/SKILL.md`** requires two checkbox shapes: a checkbox that changes
  executable behavior ends its `verify:` clause by naming the **specific test file and test case** it
  adds or extends; a prose-only checkbox instead carries the literal marker `[prose-exempt: <reader it
  binds>]` naming who consumes the prose.
- **`openspec/specs/tasks-authoring/spec.md`** gains the two shapes as a MODIFIED requirement
  (SHALL/MUST, Scenario blocks), matching the capability's existing authoring vocabulary.
- **`commands/review-plan.md`** resolves `tdd` once per pass (forgiving layered read, default
  `advisory`) and flags a behavior-changing checkbox carrying **neither** shape — **High** under
  `mandatory` (folded into the rubric's existing block-condition 5), **Medium** under `advisory`
  (reported, non-blocking). The exhaustive eight-item block list is unchanged.
- **`commands/effort.md`** replaces the dead step-3 signal row and step-2 note: round the EFFORT dial
  down one step when **every** behavior-changing checkbox in `tasks.md` already names its test case.
  The governed step-4 round-down trigger ("leaves no design judgment open") is unchanged.
- **`skills/ptp-writing-plans/behavior-tests.md`** (new) adds one `requires` assertion for the
  `[prose-exempt: …]` marker, binding `ptp-writing-plans/SKILL.md` — RED before the SKILL.md edit,
  GREEN after.

No `effort-rubric` or `ptp-writing-plans` spec delta is owed: the governed effort trigger is untouched,
and the two shapes are a `tasks-authoring` rule the skill embodies (as it embodies the manual-task ban).

## Build state

GREEN

## Context

The round-down signal is refreshed, not the governed trigger; the missing-shape finding folds into the
existing rubric block list; the fixture binds the skill that documents the marker, so this slice shares
no file with `0064_02`.

Part of splitting `Strengthen ptp's TDD discipline and add a tdd config key that makes it enforceable`
into slices `0064_01_tdd-config-key`, `0064_02_apply-tdd-gate-and-test-entry`,
`0064_03_review-tdd-enforcement`, `0064_04_planner-testability-and-effort`, `0064_05_version-bump`. This
slice depends on `0064_01_tdd-config-key`, `0064_02_apply-tdd-gate-and-test-entry`.
