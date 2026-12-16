# Proposal — 0027_02_symmetric-reviewer-gate

## Why

The reviewer gate in `ptp-codex-mode` hardcodes "Codex is always the reviewer," which blocks
running Claude as the reviewer when Codex is the main agent; generalizing this one source-of-truth
skill into a symmetric main/reviewer gate is the primitive every dual-reviewer orchestrator needs
before roles can be swapped.

## What Changes

- Restate `ptp-codex-mode`'s gate around the symmetric invariant **"the MAIN agent's phase
  always runs; only the REVIEWER agent's phase is gated,"** where main/reviewer come from
  `ptp-agent-roles` (0027_01).
- Restate today's `codex.mode` decision table verbatim as the **`reviewer=codex`** special case
  (byte-identical default behavior).
- Add the composition rule: `codex.mode` gates the reviewer phase **only when the reviewer is
  Codex**; when the reviewer is Claude, `codex.mode`/PATH probe/`codex exec` are **not**
  consulted and the Claude reviewer **always runs** (mirroring how the Superpowers phase always
  runs today).
- Keep **all Codex-invocation mechanics** (the `codex exec -s read-only [-m][-c
  model_reasoning_effort] -` flag-append rule, `codex.model`/`codex.reasoningEffort` resolution)
  owned by `ptp-codex-mode`.
- Generalize the skip-line and terminal-state vocabulary to name the actual reviewer, keeping
  the `reviewer=codex` strings identical to today.
- **No** edits to the four `*-full` orchestrators or the `full*` family (that is 0027_03) and
  **no** main-Codex invocation wiring (that is 0027_04).

## Context

`skills/ptp-codex-mode/SKILL.md` is the single source of truth every dual-reviewer orchestrator
references. It encodes an asymmetry: the Superpowers (Claude) phase always runs, and only the
Codex phase is gated by `codex.mode` (auto/required/off) plus a `codex --version` PATH probe. It
owns the `codex exec` flag-append rule, the non-silent-skip line
(`Codex phase skipped (mode=…)`), and the mode-skip terminal state
(`PHASE 1 DONE — CODEX SKIPPED (mode=…)`).

Slice 0027_01 introduces `skills/ptp-agent-roles/SKILL.md`, which resolves `roles.main` and derives
`{ main, reviewer }`. This slice generalizes the gate so the gated phase is the resolved
*reviewer* agent. The default (`roles.main=claude` → reviewer=codex) must remain byte-identical
to today. The key subtlety is that `codex.mode` is fundamentally about the Codex CLI, so it must
gate the reviewer **only** when the reviewer is Codex; a Claude reviewer is the existing
Superpowers review loop and always runs.

This is deliberately a primitive-only upgrade: it changes the contract, not the orchestrators
that print phases. Those are rewired in 0027_03; main-agent-as-Codex invocation is 0027_04.

## Goals

- `ptp-codex-mode` states the symmetric invariant and consumes `ptp-agent-roles` to identify the
  reviewer.
- With `roles.main=claude` (reviewer=codex), the gate behavior is byte-identical to today's
  `codex.mode` table, PATH probe, skip line, and terminal state.
- With `roles.main=codex` (reviewer=claude), the contract specifies a Claude reviewer that always
  runs and never consults `codex.mode`, the PATH probe, or `codex exec`.
- All Codex-invocation mechanics remain owned by `ptp-codex-mode`.

## Non-goals

- Rewiring the four `*-full` orchestrators or the `full*` family phase ordering (0027_03).
- Wiring the main Codex invocation for planning/implementation, including how
  `codex.mode`/`codex.model`/`codex.reasoningEffort` govern a *main* Codex (0027_04).
- Changing `ptp-agent-roles` (0027_01) or adding config keys.
- Auto-detection of the driving CLI (0027_05).

## Alternatives considered

- **New `ptp-reviewer-gate` skill, demote `ptp-codex-mode` to Codex-mechanics-only.** Cleaner
  separation, but a rename touching every `ptp-codex-mode` reference across the orchestrators —
  bleeding into 0027_03's surface and risking the default-preservation invariant. Higher blast
  radius, lower reversibility. Rejected as premature.
- **Put the symmetric contract in `ptp-agent-roles`.** That skill is a pure config→roles
  resolver; the gate decision (mode, PATH probe, skip reporting) is reviewer-mechanics and
  belongs with the reviewer-gate owner. Rejected on separation-of-concerns.
- **Do nothing here; fold the direction logic straight into the orchestrators (0027_03).** Would
  duplicate the gate decision across four orchestrators — the exact drift `ptp-codex-mode`
  exists to prevent. Rejected.

## Design

**Symmetric invariant.** `ptp-codex-mode` gains an explicit statement: the MAIN agent's phase
always runs; only the REVIEWER agent's phase is gated. Main/reviewer come from `ptp-agent-roles`.

**Reviewer=codex (default) branch.** Restate the existing decision table verbatim: `required` →
run, or STOP if `codex` absent; `auto` → run if `codex` on PATH, else skip + report
`Codex phase skipped (mode=auto, codex not found)`; `off` → skip without probing + report
`Codex phase skipped (mode=off)`. The `codex exec` flag-append rule and
`codex.model`/`codex.reasoningEffort` apply. Terminal state
`PHASE 1 DONE — CODEX SKIPPED (mode=…)`. All identical to today.

**Reviewer=claude branch.** The reviewer is the Superpowers review loop. It **always runs**
(mirroring the always-run Superpowers phase today). `codex.mode` is **not** consulted for the
reviewer gate; there is no PATH probe and no `codex exec` for a Claude reviewer. (When main=codex,
`codex.mode`/`codex.model`/`codex.reasoningEffort` instead govern the *main* Codex invocation —
that wiring is 0027_04 and is out of scope here; this slice only states they do not gate a Claude
reviewer.)

**Composition rule (stated once).** `codex.mode` concerns the Codex CLI: it gates the reviewer
phase iff the reviewer is Codex. It never gates a Claude phase.

**Vocabulary generalization.** The skip line and terminal-state descriptions are generalized in
the contract to name the actual reviewer, but the `reviewer=codex` strings stay identical to
today; the orchestrators that *print* these are edited in 0027_03.

## Risks & edge cases

- **Default drift** — mitigated: the `reviewer=codex` branch is specified as byte-identical to
  today and asserted by a named spec requirement; no orchestrator is edited.
- **codex.mode misapplied to a Claude reviewer** — mitigated: the composition rule explicitly
  scopes `codex.mode` to reviewer=codex only.
- **`off` mode with a Claude reviewer** — `codex.mode=off` does not suppress a Claude reviewer;
  it concerns Codex only, so the Claude reviewer still runs. Called out explicitly.
- **`required` mode with a Claude reviewer** — likewise not applicable to a Claude reviewer;
  `required` cannot force or block a Claude phase. Called out.
- **Consumer expecting new print strings** — orchestrators still print today's strings until
  0027_03; this slice only defines the generalized vocabulary.

## Impact

- Affected spec capability: `codex-mode` (MODIFIED — generalized to a symmetric reviewer gate,
  with the Codex path preserved); references the new `agent-roles` capability from 0027_01.
- Backwards-compatibility: N/A — pre-production; default `roles.main=claude` keeps every
  dual-reviewer flow byte-identical.
- Docs: the skill text itself; no README schema change (no new key here). Migration: none.

## Success criteria

- `ptp-codex-mode` states the symmetric invariant and references `ptp-agent-roles`.
- The `reviewer=codex` path reproduces today's behavior exactly (table, PATH probe, skip line,
  terminal state, flag-append rule).
- The `reviewer=claude` path specifies "always runs; no `codex.mode`/PATH/`codex exec`."
- All Codex-invocation mechanics remain in `ptp-codex-mode`.
- No `*-full` orchestrator or `full*`-family file is modified in this change.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0027_02_symmetric-reviewer-gate\brainstorm.md`
- Part of splitting "detect which model (Claude vs Codex) is running the initial ptp command,
  and swap main-agent/reviewer roles accordingly" into slices 0027_01_agent-role-config-foundation,
  0027_02_symmetric-reviewer-gate, 0027_03_symmetric-review-orchestrators,
  0027_04_main-implementer-either-cli, 0027_05_main-agent-autodetection. This slice (0027_02)
  depends on 0027_01 (the `ptp-agent-roles` role resolution it consumes).
