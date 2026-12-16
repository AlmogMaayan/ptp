# Proposal — 0027_03_symmetric-review-orchestrators

## Why

ptp's dual-reviewer orchestrators hardcode "Superpowers (Claude) loop then Codex loop," so review
flows cannot run Codex as the main reviewer with Claude gated; rewiring them to a symmetric
"main-agent loop then reviewer-agent loop" (consuming 0027_02's gate) delivers the reversed review
orchestration — the user-visible half of role-swap — while keeping the default byte-identical.

## What Changes

- Rewire the four `*-full` review orchestrators — `commands/review-full.md`,
  `commands/review-plan-full.md`, `commands/review-brainstorm-full.md`,
  `commands/review-prd-full.md` and skills `ptp-review-brainstorm-full`, `ptp-review-prd-full`,
  plus the shared loop protocol `skills/ptp-review-loop/SKILL.md` — from "Superpowers phase then
  Codex phase" to "**MAIN-agent phase then REVIEWER-agent phase**," resolving roles via 0027_02.
- Rewire the `-full` family that runs a `-full` review as a phase — `full`, `full-run`,
  `brainstorm-full`, `prd-full` and skills `ptp-full`, `ptp-full-run`, `ptp-brainstorm-full`,
  `ptp-prd-full` — the same way.
- Generalize `workflows/ptp-full-run.js`'s review-agent prompt/labels to "main loop then reviewer
  loop," **keeping the machine `terminalState` enum values (`BOTH_PHASES_DONE`, `PHASE1_CAP`,
  `PHASE2_CAP`) unchanged** so the convergence gate is not broken.
- Generalize print sites (terminal states, skip lines) to **name the actual reviewer**; the
  reviewer=codex strings stay byte-identical to today.
- Preserve symmetrically: "Phase 2 starts only if Phase 1 converges," and "mode-skip = gate
  success" (a gated reviewer phase skipped by its gate is still green-class gate-success).
- **No** changes to config, `ptp-agent-roles`, or the `ptp-codex-mode` gate contract (0027_01/02),
  and **no** change to the main *implementer* path (0027_04).

## Context

The two-phase structure lives across many files. `commands/review-full.md` labels
`### Phase 1 — Superpowers code-review loop` and `### Phase 2 — Codex code-review loop`, gates
Phase 2 on `codex.mode`, and prints terminal states `BOTH PHASES DONE`,
`PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `PHASE 2 ITERATION CAP REACHED`. The shared loop protocol
`skills/ptp-review-loop/SKILL.md` carries phase labels and writes review-convergence markers. The
`-full` family orchestrators run a `-full` review as a phase. `workflows/ptp-full-run.js` prompts
its review agent to "Run the review-full protocol (Superpowers loop then Codex loop)" and gates on
`review.terminalState !== 'BOTH_PHASES_DONE'`, with telemetry fields `superpowersFixes`/
`codexFixes`.

Slice 0027_01 added `ptp-agent-roles`; slice 0027_02 generalized `ptp-codex-mode` into a symmetric
reviewer gate and generalized the skip/terminal *vocabulary*. This slice consumes that contract to
rewire the orchestrators' **phase ordering and print sites**. Because a Claude reviewer always runs
(0027_02), the only skip terminal state remains the Codex one — so the generalization is mainly
about making Phase 1/Phase 2 *content* role-conditional and preserving the machine gate.

## Goals

- All eight orchestrators + `ptp-review-loop` + `ptp-full-run.js` order phases as
  main-then-reviewer, resolving roles via the 0027_02 contract.
- With `roles.main=claude`, every terminal state, skip line, convergence decision, and machine
  `terminalState` value is byte-identical to today.
- With `roles.main=codex`, Phase 1 is the Codex main loop, Phase 2 is the always-run Claude
  reviewer loop (never gated), labels name the actual reviewer, and the Claude reviewer always runs.
- The convergence gates (`/ptp:full`, `ptp-full-run`) and mode-skip=gate-success hold
  symmetrically.

## Non-goals

- Changing the reviewer-gate contract, `ptp-codex-mode` mechanics, or `ptp-agent-roles`
  (0027_01/02).
- Changing the main *implementer/apply/effort* path so Codex plans/implements (0027_04).
- Renaming or restructuring the machine `terminalState` enum.
- Auto-detecting the driving CLI (0027_05).

## Alternatives considered

- **Rename the machine `terminalState` enum to be role-neutral / add role-specific skip states.**
  Churns the contract `ptp-full-run.js` gates on and risks the convergence-gate success mapping,
  for no user value (`BOTH PHASES DONE` is already reviewer-neutral, and only a Codex reviewer can
  be skipped). Rejected — higher blast radius, lower reversibility.
- **Introduce a parallel set of reversed-direction orchestrator commands.** Duplicates eight
  orchestrators and doubles maintenance; direction is a parameter, not a new command family.
  Rejected.
- **Chosen: role-conditional phase ordering with the machine enum unchanged.** Minimal blast
  radius per file, default byte-identical, no workflow-schema migration.

## Design

**Phase mapping.** Each orchestrator resolves `{ main, reviewer }` (0027_01 via the 0027_02
contract) and runs Phase 1 = main-agent review loop (always runs), Phase 2 = reviewer-agent review
loop (gated per 0027_02: `codex.mode` gate iff reviewer=codex, else always runs).

**Structural invariants preserved.** "Phase 2 starts only if Phase 1 converges" and
"mode-skip = gate success" apply to whichever agent is the reviewer. The `/ptp:full`
plan-convergence gate and `ptp-full-run`'s review-convergence gate keep keying on
`BOTH_PHASES_DONE`, which a mode-skipped reviewer phase still yields.

**Print-site generalization.** Phase labels become "Phase 1 — <main> review loop" / "Phase 2 —
<reviewer> review loop." Terminal/skip strings name the actual reviewer; when reviewer=codex the
strings are byte-identical to today (`PHASE 1 DONE — CODEX SKIPPED (mode=…)`,
`Codex phase skipped (mode=…)`). `BOTH PHASES DONE` is reviewer-neutral and unchanged. Because a
Claude reviewer is never gated, no Claude-skip terminal state is introduced.

**Workflow.** `workflows/ptp-full-run.js`: generalize the review-agent prompt to "main loop then
reviewer loop" and the human labels; keep `terminalState` enum values and the `BOTH_PHASES_DONE`
gate check unchanged. Telemetry field names (`superpowersFixes`/`codexFixes`) MAY be renamed to
`mainFixes`/`reviewerFixes` or left as-is (internal only) — either way the gate is unaffected.

## Risks & edge cases

- **Default drift across many files** — mitigated: named byte-identical requirement; reviewer=codex
  strings preserved verbatim; a grep asserts today-strings still exist.
- **Breaking the convergence gate** — mitigated: machine `terminalState` enum values unchanged;
  only human labels/prompt text change.
- **Half-generalized print sites** — mitigated: a task enumerates every hardcoded
  "Superpowers"/"Codex" phase reference across the eight files + workflow + loop skill and makes
  each role-conditional.
- **Mode-skip with a Claude reviewer** — a Claude reviewer never skips (always runs), so the skip
  path is Codex-only; the reversed direction simply runs both phases. Called out.
- **Iteration-cap terminal states** — `PHASE 2 ITERATION CAP REACHED` applies to whichever agent
  is the reviewer; wording generalized but semantics unchanged.

## Impact

- Affected spec capabilities: `review-loop` (MODIFIED — symmetric phase ordering + print sites);
  references `codex-mode` (0027_02) and `agent-roles` (0027_01). Touches orchestrator command/skill
  prompts and `workflows/ptp-full-run.js`.
- Backwards-compatibility: N/A — pre-production; default `roles.main=claude` keeps every review
  flow byte-identical, including the machine `terminalState` contract.
- Docs: orchestrator command descriptions may mention the symmetric behavior; no README schema
  change. Migration: none (machine enum stable).

## Success criteria

- The eight orchestrators + `ptp-review-loop` + `ptp-full-run.js` order phases main-then-reviewer.
- Default: byte-identical terminal states, skip lines, convergence decisions, and machine enum
  values (verifiable by grep for the preserved strings and enum values).
- Reversed: Phase 1 = Codex main loop, Phase 2 = always-run Claude reviewer loop (never gated);
  labels name the actual reviewer; Claude reviewer always runs.
- Convergence gates and mode-skip=gate-success hold symmetrically.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0027_03_symmetric-review-orchestrators\brainstorm.md`
- Part of splitting "detect which model (Claude vs Codex) is running the initial ptp command, and
  swap main-agent/reviewer roles accordingly" into slices 0027_01_agent-role-config-foundation,
  0027_02_symmetric-reviewer-gate, 0027_03_symmetric-review-orchestrators,
  0027_04_main-implementer-either-cli, 0027_05_main-agent-autodetection. This slice (0027_03)
  depends on 0027_02 (the symmetric reviewer gate) and transitively 0027_01.
