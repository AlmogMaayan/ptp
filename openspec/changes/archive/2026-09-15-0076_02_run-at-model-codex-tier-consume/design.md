# Design — 0076_02_run-at-model-codex-tier-consume

## Decisions

### 1. The caller's Claude target literal is the tier signal

`ptp-run-at-model` needs to know which tier a running command belongs to.  It does not add a new
command classifier.  The caller already passes a Claude target literal that encodes the tier: the
mechanical family passes `sonnet.medium` and the judgment family passes `opus.high`.  The `main=codex`
branch maps that literal to the Codex tier — `sonnet.medium` → mechanical, `opus.high` → judgment.

This works because the Claude-only `model:` override token is inert under `main=codex`, so a tier
command's effective target is always its stated default literal.  The literal is therefore a reliable
tier signal.  Keeping the classification pinned to the existing target table also satisfies the
requirement that the classification itself is unchanged: no command moves between tiers.

### 2. Fallback layering, not a second STOP

The tier keys are consumed with a forgiving fallback.  The resolution order is: select the tier from
the caller literal, read that tier's Codex key, and if it is missing or malformed, fall back to the
flat `codex.model` / `codex.reasoningEffort`.  A caller target that is neither literal takes the same
flat fallback.  The branch never STOPs on a tier-config typo.

This makes the slice independently coherent and GREEN even before `0076_01` lands: with no tier keys
defined, every tier command falls back to today's flat sourcing, so behavior is unchanged rather than
broken.  The per-tier keys' own layered forgiving resolution lives in `ptp-codex-mode`; this branch
only chooses the tier and applies the flat fallback, so no forgiving-reader logic is duplicated here.

### 3. Constraint 4 is a consistency touch, not a semantics change

Changing the effort source forces one reconciliation in the four-constraints section.  Constraint 4
states that effort is a soft hint in both directions.  That semantic is unchanged.  Only its incidental
phrase naming `codex.reasoningEffort` as the source is de-hardcoded to "the resolved reasoning effort",
so the constraint does not contradict the new tier-based sourcing.  This is why the four-constraints
requirement appears in the spec delta despite the soft-hint semantics being an out-of-scope fence.

## Interfaces

`ptp-codex-mode` owns and resolves the per-tier config keys, matching its existing ownership of all
`codex.*` resolution.  `ptp-run-at-model` only dispatches: it selects the tier and reads the resolved
value.  This slice therefore adds no config-key definition to `ptp-run-at-model` and defines no schema;
the schema is `0076_01`'s.

## Out of scope

The `effort.md`-driven apply arm ("read line 1 of `effort.md`") is untouched.  This slice edits only
the fixed-literal-target (tier command) arm of the `main=codex` branch and leaves the apply seam clean
for `0076_03_codex-effort-rubric`.
