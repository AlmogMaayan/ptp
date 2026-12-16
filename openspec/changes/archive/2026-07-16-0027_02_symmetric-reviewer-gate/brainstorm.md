# Brainstorm — 0027_02_symmetric-reviewer-gate

## Context / problem

`skills/ptp-codex-mode/SKILL.md` is ptp's single source of truth for the reviewer gate. It
hardcodes an asymmetry: the **Superpowers (Claude) phase always runs** and only the **Codex
phase** is gated (by `codex.mode` = auto/required/off + a `codex --version` PATH probe). It
also owns the `codex exec -s read-only [-m][-c model_reasoning_effort] -` flag-append rule, the
non-silent-skip line, and the mode-skip terminal state.

Slice 0027_01 introduced `ptp-agent-roles`, which resolves `roles.main` and derives
`{ main, reviewer }`. This slice (0027_02) generalizes the *gate primitive* so the gated phase
is the **reviewer agent** named by `ptp-agent-roles`, not hardcoded Codex — while leaving the
default (`roles.main=claude`, reviewer=codex) byte-identical to today. It does **not** rewire
the four `*-full` orchestrators' phase ordering; that is slice 0027_03. It only upgrades the
contract those orchestrators consume.

## The core invariant to extract

Today's rule "Superpowers phase always runs; only the Codex phase is gated" is a *special case*
of a symmetric invariant:

> **The MAIN agent's phase always runs; only the REVIEWER agent's phase is gated.**

- `roles.main=claude` (default): main=Claude (Superpowers phase, always runs), reviewer=Codex
  (gated) → today's exact behavior.
- `roles.main=codex`: main=Codex (main phase, always runs), reviewer=Claude (gated).

## How codex.mode composes (the subtle part)

`codex.mode` is fundamentally about **the Codex CLI**: does the Codex reviewer run, and is it
required/optional. So the honest composition is:

- **`codex.mode` gates the reviewer phase ONLY when the reviewer is Codex.** When
  reviewer=codex (i.e. main=claude), the full existing table applies: required → run or STOP;
  auto → run if `codex` on PATH else skip+report; off → skip without probing. The
  `codex exec` flag-append rule and `codex.model`/`codex.reasoningEffort` also apply here.
- **When the reviewer is Claude (main=codex), `codex.mode` is NOT consulted for the reviewer
  gate.** A Claude reviewer is the Superpowers review loop, which already exists and always
  runs today as the non-gated phase — so the Claude reviewer **always runs** (mirroring how the
  Superpowers phase always runs today). There is no PATH probe, no `codex exec`, no
  `codex.mode` for a Claude reviewer. (Note: when main=codex, `codex.mode`/`codex.model`/
  `codex.reasoningEffort` instead govern the *main* Codex invocation — but that wiring belongs
  to slice 0027_04, the implementer path; this slice only states that they do NOT gate a Claude
  *reviewer*.)

This keeps `codex.mode` semantically coherent: it always concerns the Codex CLI, never a Claude
phase.

## Ownership boundary

`ptp-codex-mode` stays the owner of **all Codex-invocation mechanics**: the `codex exec`
flag-append rule, `codex.mode`/`codex.model`/`codex.reasoningEffort` resolution. This slice does
not move those out. What it adds is a **symmetric decision contract** framed around
main/reviewer (consuming `ptp-agent-roles`), with today's `codex.mode` table restated as the
`reviewer=codex` special case.

## Assumptions (autonomous-mode, documented)

- The Claude reviewer phase == the existing Superpowers review loop (already the always-run
  phase in every `*-full` review today). No new reviewer machinery is invented here.
- This slice edits `skills/ptp-codex-mode/SKILL.md` (the contract text). It does NOT edit the
  four `*-full` orchestrator commands/skills — those consume the upgraded contract in 0027_03.
- Terminal-state / non-silent-skip wording is generalized in the contract so it can name the
  actual reviewer, but the orchestrators that *print* those states are edited in 0027_03. This
  slice defines the generalized vocabulary; 0027_03 applies it at the print sites. To keep this
  slice self-consistent, the `reviewer=codex` wording stays byte-identical to today.

## Options considered

### A. Generalize `ptp-codex-mode` in place with a symmetric contract section (CHOSEN)
Add a "symmetric reviewer gate" framing to `ptp-codex-mode`, keep the `codex.mode` table as the
`reviewer=codex` case, state the Claude-reviewer-always-runs rule, keep all Codex mechanics
here. Pro: one source of truth, minimal blast radius, default byte-identical. Con: the skill now
spans both the general invariant and the Codex specifics — acceptable since Codex mechanics
genuinely live here.

### B. Create a new `ptp-reviewer-gate` skill and demote `ptp-codex-mode` to Codex-mechanics-only
Cleaner separation but a large rename touching every reference to `ptp-codex-mode` across the
orchestrators — which would bleed into 0027_03's surface and risk the default-preservation
invariant. Rejected as premature; can be revisited if the file grows unwieldy.

### C. Put the symmetric contract in `ptp-agent-roles`
Rejected: `ptp-agent-roles` is a pure resolver (config→roles). The gate decision (mode probe,
PATH check, skip reporting) is reviewer-mechanics and belongs with the reviewer-gate owner.

## Chosen design (summary)

Upgrade `skills/ptp-codex-mode/SKILL.md`:
1. Add the symmetric invariant: main phase always runs; only the reviewer phase is gated.
2. Consume `ptp-agent-roles` to know who the reviewer is.
3. State the composition rule: `codex.mode` gates the reviewer **iff** reviewer=codex; a Claude
   reviewer always runs and never consults `codex.mode`/PATH/`codex exec`.
4. Restate today's `codex.mode` table verbatim as the `reviewer=codex` special case
   (byte-identical default behavior).
5. Keep all Codex-invocation mechanics (flag-append rule, model/effort resolution) here.
6. Generalize the vocabulary for the skip line and terminal state to name the reviewer, while
   keeping the `reviewer=codex` strings identical to today; print-site edits are 0027_03.

## Risks

- **Accidental default drift.** Mitigation: the `reviewer=codex` branch must be described as
  byte-identical to today; a named spec requirement asserts it, and no orchestrator is edited.
- **codex.mode semantic confusion.** Mitigation: explicitly state `codex.mode` concerns the
  Codex CLI only and never gates a Claude reviewer.
- **Scope bleed into 0027_03/0027_04.** Mitigation: this slice edits only `ptp-codex-mode`;
  main-Codex invocation wiring is deferred to 0027_04, print-site edits to 0027_03.

## Success criteria

- `ptp-codex-mode` states the symmetric invariant and consumes `ptp-agent-roles`.
- The `reviewer=codex` path is byte-identical to today's `codex.mode` behavior.
- The `reviewer=claude` path specifies "Claude reviewer always runs; `codex.mode`/PATH/`codex
  exec` not consulted."
- All Codex-invocation mechanics remain owned by `ptp-codex-mode`.
- No orchestrator command/skill file is edited in this slice.
