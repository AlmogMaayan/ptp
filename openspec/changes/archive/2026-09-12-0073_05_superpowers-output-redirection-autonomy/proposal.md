# superpowers output redirection + autonomy

## Why

`0073_04` restores the `superpowers:<x>` invocation arms but leaves them pointing at Superpowers' own
defaults — `docs/superpowers/specs/…-design.md` (committed), `docs/superpowers/plans/…`, and a human
approval gate (installed Superpowers 6.3.0 `skills/brainstorming/SKILL.md:100,206,91`,
`skills/writing-plans/SKILL.md:18,10`). ptp writes into its own workspace-relative tree, never
auto-commits, and runs autonomously. This slice makes the restored `superpowers` arms behave that way.

## What Changes

- Append a workspace-root-aware **output-path override + autonomy-suppression clause** (marker
  `superpowers-output-override`) to the restored `superpowers:<x>` **writing** arms from `0073_04`,
  editing the same 8 caller files further. The clause extends each restored branch line already marked
  `tdd-plugin=superpowers`.
- **Path-override variant** (brainstorm family + plan `writing-plans`): redirect output to the ptp target
  anchored to the root carried via `ptp-run-at-model` part (g) — `openspec/changes/<change-id>/brainstorm.md`,
  `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`, or consumed into
  `openspec/changes/<change-id>/tasks.md`; never `docs/superpowers/...` or `docs/plans/`.
- **Autonomy-only variant** (`systematic-debugging` under `/ptp:analyze`): suppress commit + approval
  gate; the analysis-doc path is already `ptp-analyze`-governed.
- Suppress Superpowers' auto-commit and approval gate at every clause site, adapted from ptp's own
  autonomous-mode wording (`skills/ptp-brainstorming/SKILL.md:16-25,62-63`).
- The review-family arms get **no** new text — their no-commit/no-gate posture is discharged by the
  generic directive `0073_03` already carries into every main-run prompt.

## Capabilities

- **Modified Capabilities**: `superpowers-migration` gains one minimal ADDED **mechanism** requirement
  stating the restored writing arms redirect output to ptp targets and run autonomously. The holistic
  two-environment policy rewrite is `0073_07`'s and supersedes this.

## Impact

- Prose-only edits to 8 caller `.md` files; no executable code changes. The `ptp` default arm is
  untouched. Verification is grep-based plus the unchanged behavior-test suite and `openspec validate`.

## Context

Part of splitting the TDD-plugin-superpowers-switch request into epic 0073's slices
(`0073_01`…`0073_07`). This slice depends on `0073_04_restore-superpowers-call-sites`.

## Build state

GREEN
