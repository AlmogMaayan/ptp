# Tasks — 0015_01_brainstorm-full-command

## Implementation tasks

- [x] Create `commands/brainstorm-full.md` — thin entry point for `/ptp:brainstorm-full` that:
  - has frontmatter with `description` and `argument-hint`
  - documents the inputs (`$ARGUMENTS` = change request)
  - runs the branch guard preamble (outer session, after id allocation)
  - resolves `codex.mode` in outer preconditions (required + missing codex → STOP)
  - allocates change id in the outer session per `ptp-change-selector` §4
  - delegates orchestration to the `ptp-brainstorm-full` skill
  - lists hard rules consistent with `ptp-full` adapted for brainstorm context

- [x] Create `skills/ptp-brainstorm-full/SKILL.md` — owns the two-phase orchestration:
  - **Purpose** — one-paragraph description of the union pattern
  - **Inputs** — `request` field
  - **Precondition** — `codex.mode` single up-front resolution (defers to `ptp-codex-mode`)
  - **Phase A (brainstorm):** outer session allocates id → branch guard → `ptp-run-at-model` at
    `opus.high` to run the `/ptp:brainstorm` steps 2–8 subagent → relay Phase A result
  - **Brainstorm-gate:** read `brainstorm.md`; missing → STOP with recommendation
  - **Phase B (review):** outer session calls `ptp-run-at-model` at `opus.high` to run the
    `ptp-review-brainstorm-full` skill with pre-resolved `codex.mode` → relay terminal state
  - **Terminal report** — all four `review-brainstorm-full` terminal states + brainstorm-gate STOP,
    with correct next-step recommendations per state
  - **Hard rules** — no archiving, no auto-commit, no re-confirmation between phases, brainstorm-gate
    blocks Phase B, codex.mode only `required` STOPs up front

- [x] Update `README.md` — add `/ptp:brainstorm-full` to the command reference table (after the
  `/ptp:review-brainstorm-full` entry in the brainstorm pipeline section)

- [x] Update `openspec/specs/review-brainstorm/spec.md` — append new requirements:
  - `### Requirement: brainstorm-full command` (SHALL provide `/ptp:brainstorm-full`, thin entry,
    delegates to `ptp-brainstorm-full` skill, runs `ptp-run-at-model` at `opus.high` per phase,
    branch guard, codex.mode, brainstorm-gate, etc.)
  - `### Requirement: ptp-brainstorm-full skill` (SHALL own orchestration contract, Phase A + gate +
    Phase B, terminal states, hard rules)
  - Scenarios for each key behaviour (happy path, brainstorm-gate STOP, codex.mode required STOP,
    mode-skip green state, cap states)

## Verification task

- [x] Verify: `openspec validate 0015_01_brainstorm-full-command --strict` passes with no errors
- [x] Verify: `commands/brainstorm-full.md` frontmatter has both `description` and `argument-hint`
- [x] Verify: `skills/ptp-brainstorm-full/SKILL.md` has all required sections (Purpose, Inputs,
  Precondition, Phase A, Brainstorm-gate, Phase B, Terminal report, Hard rules)
- [x] Verify: spec delta adds both requirements (command + skill) with ≥2 scenarios each
- [x] Verify: the only existing files modified are `openspec/specs/review-brainstorm/spec.md` and `README.md`
