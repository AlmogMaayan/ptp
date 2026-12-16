# Brainstorm — 0076_02_run-at-model-codex-tier-consume

## Decision

Make `ptp-run-at-model`'s `main=codex` write-capable branch resolve model and reasoning
effort **by command tier** for the fixed-target (tier) commands.  The branch classifies the
running command into the same mechanical-vs-judgment tiers the Claude target table already
uses.  It then reads the Codex per-tier config keys that `0076_01_codex-command-tier-config`
defines under `ptp-codex-mode`'s ownership.  This replaces today's flat sourcing, where every
Codex main run took its model from `codex.model` and its effort from `codex.reasoningEffort`
regardless of which command was running.

The classification is unchanged.  The caller already supplies a Claude target literal that
encodes the tier: `sonnet.medium` is the mechanical family (archive, archive-force, master,
deploy) and `opus.high` is the judgment family (analyze, brainstorm, plan, plan-multiple,
prd, review).  This slice maps that already-supplied literal to the matching Codex tier key.
It invents no new command classifier and moves no command between tiers.

## Forgiving-reader posture

A missing tier key, a malformed tier key, or a caller target that is neither the mechanical
nor the judgment literal falls back to today's flat `codex.model` / `codex.reasoningEffort`
sourcing.  The branch never STOPs over a tier-config typo.  This mirrors the layered-config
forgiving-reader posture `ptp-codex-mode` already uses for `codex.model` and
`codex.reasoningEffort` themselves.  The per-tier keys are resolved by `ptp-codex-mode`, so
their own forgiving resolution is owned there; this branch only chooses which tier to read
and applies the fallback when the read yields nothing usable.

## Confirmed overturn

The `ptp-run-at-model` hard rule "No new config keys; model/effort come from `codex.model` /
`codex.reasoningEffort`" is overturned.  This is deliberate, not accidental.  New per-tier
config keys are now sanctioned as the primary source for tier commands, with the flat keys
demoted to the fallback source.  The overturn is recorded plainly in `proposal.md`.

## Alternatives considered

- **A — Consume `ptp-codex-mode` tier keys, mapping the caller's Claude target literal to a
  tier (chosen).**  Achieves per-command dispatch parity with the Claude table.  Keeps the
  ownership division intact: `ptp-codex-mode` resolves config, `ptp-run-at-model` dispatches.
  Reuses the target literal the caller already passes, so no second classifier is needed.
- **B — Keep flat `codex.model` / `codex.reasoningEffort`, add nothing.**  Rejected.  It
  leaves Codex without the per-command mechanical-vs-judgment split the Claude side has, which
  is the entire point of the epic.
- **C — Define the tier keys inside `ptp-run-at-model` itself.**  Rejected.  `ptp-codex-mode`
  owns all `codex.*` config resolution.  Defining keys here would split that ownership and
  contradict `0076_01`, which is the owning slice.

## Scope fences (OUT)

- The `-s workspace-write` sandbox posture and its exact flag spelling are untouched.
- The shell-out-vs-Agent-nesting constraints are untouched.
- The "effort is a soft hint" semantics are untouched.
- All `ptp-codex-mode` reviewer-gate, PATH-probe, and mode-skip logic is untouched.
- The `effort.md`-driven apply arm ("read line 1 of `effort.md`") is not rewired here.  This
  slice leaves that seam clean for `0076_03_codex-effort-rubric` to extend and preempts none
  of its work.

## Assumptions

- `0076_01_codex-command-tier-config` will define two tier keys under `ptp-codex-mode`: a
  mechanical tier (Codex model string plus `minimal|low|medium|high` effort) and a judgment
  tier (Codex model string plus effort).  This slice consumes that schema as given and does
  not re-derive it.  The sibling's files may not exist on disk when this slice runs; per the
  fan-out contract this slice does not block on or require reading them.
- Under `main=codex` the caller's Claude target for a tier command is always the command's
  stated default (`sonnet.medium` or `opus.high`), because the Claude-only `model:` override
  token is inert when `main=codex`.  So the target literal is a reliable tier signal.
- The Codex reasoning-effort vocabulary is `minimal|low|medium|high` (no `xhigh`), per the
  parent brainstorm's verified CLI evidence.
