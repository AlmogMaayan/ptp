# Codex main dispatch resolves model and effort by command tier

## Why

Under `main=codex`, every tier command dispatches at one flat `codex.model` / `codex.reasoningEffort`
pair, so Codex has no mechanical-vs-judgment split like the Claude target table gives Claude.  This
slice makes `ptp-run-at-model`'s `main=codex` branch resolve model and effort by command tier, giving
Codex the same per-command dispatch parity.

## What Changes

- **Tier-based sourcing in the `main=codex` branch.** For a tier command, `ptp-run-at-model` classifies
  the running command into the mechanical or judgment tier — the same classification the Claude target
  table already uses, unchanged — by mapping the caller's fixed Claude target literal (`sonnet.medium`
  → mechanical, `opus.high` → judgment).  It then sources the Codex model string and reasoning effort
  from the per-tier keys `0076_01_codex-command-tier-config` defines under `ptp-codex-mode`.
- **Forgiving fallback.** A missing or malformed tier key, or a caller target that is neither literal,
  falls back to the flat `codex.model` / `codex.reasoningEffort` values.  The branch never STOPs over a
  tier-config typo.
- **Confirmed overturn.** The `ptp-run-at-model` hard rule "No new config keys; model/effort come from
  `codex.model` / `codex.reasoningEffort`" is deliberately overturned.  New per-tier keys are now the
  primary source for tier commands; the flat keys are demoted to the fallback source.  This is a
  conscious decision, not an accident.
- **Consistency de-hardcode.** The four-constraints section's constraint 4 keeps its "effort is a soft
  hint" semantics unchanged, but its incidental phrase naming `codex.reasoningEffort` as the effort
  source is de-hardcoded to "the resolved reasoning effort" so the skill stays internally consistent.
- **Spec deltas.** MODIFIED `run-at-model`: the Codex-main model/effort sourcing requirement (now
  tier-based with flat fallback), and the four-constraints requirement (constraint-4 source de-hardcode).

## Scope fence (OUT)

This slice does NOT touch: the `-s workspace-write` sandbox posture or its flag spelling; the
shell-out-vs-Agent-nesting constraints; the "effort is a soft hint" semantics themselves; any
`ptp-codex-mode` reviewer-gate, PATH-probe, or mode-skip logic; and the `effort.md`-driven apply arm
("read line 1 of `effort.md`"), which is left as a clean seam for `0076_03_codex-effort-rubric` to
extend.  The per-tier config keys are owned and resolved by `ptp-codex-mode` per `0076_01`; this slice
only consumes them.

## Context

Part of splitting `0075_01_codex-main-dispatch-parity` into slices `0076_01_codex-command-tier-config`,
`0076_02_run-at-model-codex-tier-consume`, `0076_03_codex-effort-rubric`,
`0076_04_codex-model-override-token`, `0076_05_full-apply-codex-parity`.  This slice depends on
`0076_01_codex-command-tier-config`.

## Build state

GREEN
