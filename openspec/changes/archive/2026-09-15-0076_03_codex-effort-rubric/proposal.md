# Codex-flavored per-change effort rubric

## Why

`/ptp:effort` computes a per-change `{model}.{effort}` recommendation in Claude vocabulary and
`/ptp:apply` runs at it. Under `roles.main=codex` that recommendation is discarded: the Codex runtime
model/effort come from config, so a Codex apply loses the change's own complexity signal. This slice
gives Codex the same per-change rubric parity the Claude direction already has.

## What Changes

- `commands/effort.md` gains a **Codex-flavored apply rubric** that scores the **same** complexity
  signals on the same two dials and writes a second `effort.md` line. `effort.md` becomes **two lines**:
  line 1 the unchanged Claude `{model}.{effort}`; line 2 a fresh Codex `{codex-model}--{codex-effort}`.
  Both lines are written on every apply run **irrespective of `roles.main`**, so the file stays
  identical under either role and `/ptp:effort` still never resolves `roles.main`.
- Codex model tiers resolve from a **config triple** `codex.effortRubricModels.{low,mid,high}`
  (`haiku→low`, `sonnet→mid`, `opus→high`), read fresh each run; an unset slot leaves the model
  component blank so Codex's own CLI default applies. `xhigh` caps to Codex `high`.
- `skills/ptp-run-at-model/SKILL.md`'s `main==codex` apply branch is wired to **prefer line 2** over
  the command-tier default, mirroring how the Claude direction prefers a change's own line-1.
- Spec deltas: `effort-rubric` (two-line persisted contract + the new Codex-rubric requirement) and
  `run-at-model` (the apply/effort Codex acknowledgement).

## Build state

RED — the `main==codex` apply consumer arm has no tier-classification branch to extend until 0076_02_run-at-model-codex-tier-consume

## Context

Part of splitting `0075_01_codex-main-dispatch-parity` into slices `0076_01_codex-command-tier-config`,
`0076_02_run-at-model-codex-tier-consume`, `0076_03_codex-effort-rubric`,
`0076_04_codex-model-override-token`, `0076_05_full-apply-codex-parity`. This slice depends on
`0076_02_run-at-model-codex-tier-consume`.

## Confirmed overturn (deliberate)

Two existing statements are overturned on purpose, for **apply** mode only:

1. `commands/effort.md` "effort.md records a complexity recommendation only and never a runtime setting
   … nothing about [the Codex direction] is persisted in effort.md." Line 2 now **is** a persisted
   Codex recommendation `/ptp:apply` consumes.
2. The `effort-rubric` and `run-at-model` invariant that, under `roles.main=codex`, the runtime
   reasoning effort comes **solely** from `codex.reasoningEffort` and an `effort.md` value is never
   derived into `-c model_reasoning_effort`. Apply now sources both from line 2.

The **fix-mode** Codex branch is a distinct path (writes no file; consumed by review-fix, not
`/ptp:apply`): its prompt-hint-only rule is kept and only cross-referenced, so nothing ripples into the
`review-loop` capability.

## Out of scope (scope fence)

Does **not** touch: the `workspace-write` sandbox rules; the shell-out/Agent-nesting mechanics; the
"effort is a soft hint" semantics; `ptp-codex-mode`'s mode/probe/skip logic; the fix-mode consumer
contract; and `workflows/ptp-full-apply.js` per-story Codex parity (that is `0076_05`).
