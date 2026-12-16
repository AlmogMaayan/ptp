# Proposal — 0015_01_brainstorm-full-command

## Why

Running a full brainstorm-then-review cycle currently requires two manual commands with the same
change id (`/ptp:brainstorm <req>` → `/ptp:review-brainstorm-full <id>`). A single
`/ptp:brainstorm-full` command eliminates that seam exactly as `/ptp:full` eliminated the seam
between plan and run.

## What Changes

- **ADDED** `commands/brainstorm-full.md` — thin entry point for `/ptp:brainstorm-full`
- **ADDED** `skills/ptp-brainstorm-full/SKILL.md` — two-phase orchestration (brainstorm → dual-reviewer review loop)
- **MODIFIED** `openspec/specs/review-brainstorm/spec.md` — new requirements: brainstorm-full command + ptp-brainstorm-full skill
- **MODIFIED** `README.md` — add `/ptp:brainstorm-full` to command reference table

## Context

The ptp brainstorm pipeline stages are:

1. `/ptp:brainstorm` (`commands/brainstorm.md`) — allocates change id, runs autonomous brainstorming via
   `superpowers:brainstorming`, writes `openspec/changes/<id>/brainstorm.md`, stops. Delegates its
   brainstorm work to a `ptp-run-at-model` subagent at `opus.high`.
2. `/ptp:review-brainstorm-full` (`commands/review-brainstorm-full.md`) — dual-reviewer
   (Superpowers + Codex per `codex.mode`) inline-fix convergence loop, edits `brainstorm.md`,
   terminates with `BOTH PHASES DONE` / `PHASE 1 DONE — CODEX SKIPPED` / `ITERATION CAP REACHED` /
   `PHASE 2 ITERATION CAP REACHED`. Also delegates its work to a `ptp-run-at-model` subagent at
   `opus.high`.

The gap: after `/ptp:brainstorm` stops, the user must manually type `/ptp:review-brainstorm-full
<id>` with the exact change id. The parallel with `/ptp:full` (which solved the same seam between
`/ptp:full-plan` and `/ptp:full-run`) is exact — the fix is the same architecture.

The new `ptp-brainstorm-full` skill orchestrates the two phases behind a thin command, with a
brainstorm-gate between them (analogous to the plan-convergence gate in `ptp-full`).

## Goals

- User can run `/ptp:brainstorm-full <request>` and get a reviewed brainstorm without any manual
  re-invocation in between.
- After both phases, the command recommends `/ptp:plan <change-id>` so the next step is clear.
- `codex.mode` is resolved once up front per the `ptp-codex-mode` skill; `required` + missing codex
  STOPs before any work.
- The brainstorm-gate: if `brainstorm.md` is not written after the brainstorm phase (brainstorm
  failed), the command STOPs and does not enter the review phase.
- All four terminal states from `review-brainstorm-full` are surfaced accurately: `BOTH PHASES DONE`,
  `PHASE 1 DONE — CODEX SKIPPED`, `ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`.
- The new command and skill are consistent with the existing command → skill delegation pattern.

## Non-goals

- **Does not continue into `/ptp:plan`** — stops after the review phase and recommends it.
- **Does not replace `/ptp:brainstorm` or `/ptp:review-brainstorm-full`** — both remain as
  standalone commands for users who want finer control.
- **Does not introduce new terminal states** — reuses the four states from `review-brainstorm-full`.
- **Does not add a workflow** — `brainstorm-full` processes one change id sequentially; no fan-out
  or workflow resume needed.
- **Does not support multi-change selectors for the brainstorm phase** — the brainstorm phase
  allocates a new change id from the request, so it is always a producer. The review phase follows
  the id allocated in the brainstorm phase.

## Alternatives considered

### Option A — Inline orchestration in the command, no new skill

All orchestration logic in `commands/brainstorm-full.md`, no `skills/ptp-brainstorm-full/SKILL.md`.

- **Effort:** lower (one file vs. two).
- **Risk:** inconsistent with the established command → skill delegation pattern used by every
  dual-phase command (`/ptp:full`/`ptp-full`, `/ptp:review-brainstorm-full`/`ptp-review-brainstorm-full`).
  The orchestration contract has no single authoritative source; future readers must re-derive it
  from the command file.
- **Reversibility:** same as Option B.
- **Chosen against:** consistency and the single-source-of-truth pattern win over the marginal file
  savings.

### Option C — Reuse the ptp-full-run workflow pattern

Command + skill + a workflow script (like `workflows/ptp-full-run.js`).

- **Effort:** high — workflow infrastructure with state machine, resume, three-bucket terminal report.
- **Risk:** over-engineering; workflows are designed for multi-slice fan-out with parallel agents.
  A single sequential change id needs none of this.
- **Reversibility:** harder — workflow machinery to undo.
- **Chosen against:** the simplest correct abstraction for a single sequential two-phase flow is a
  skill, not a workflow.

## Design

### Command (`commands/brainstorm-full.md`)

A thin entry point, identical in shape to `commands/review-brainstorm-full.md`. Outer-session steps
in order:

1. **Codex.mode resolution** (abort-guaranteeing, runs first) — resolve once per `ptp-codex-mode`;
   if `required` + codex missing → STOP (no work done).
2. **Allocate change id** — per `ptp-change-selector` §4 epic allocation. If the user passes a
   fully-formed `XXXX_NN_<desc>` id, preserve it verbatim (same rule as `/ptp:brainstorm`).
3. **Branch guard** — `ptp-branch-guard` preamble on the allocated id: on `master`, derive
   `ptp/<change-id>` and launch `ptp-branch-prep` workflow before any file write; on a feature
   branch, no-op.
4. **Delegate to `ptp-brainstorm-full` skill** — passes the allocated change id and resolved
   `codex.mode`. The skill spells out the two sequential `ptp-run-at-model` calls (one per phase)
   and the brainstorm-gate between them.

### Skill (`skills/ptp-brainstorm-full/SKILL.md`)

Owns the two-phase orchestration. The command has already allocated the change id, run the branch
guard, and resolved `codex.mode` before invoking the skill — the skill receives these as inputs and
does not redo them.

**Phase A — brainstorm:**
- Invoke `ptp-run-at-model` at `opus.high` to run the brainstorm work (steps 2–7 of
  `/ptp:brainstorm`: load context → autonomous brainstorming → present options → recommend → persist
  `brainstorm.md`). Step 8's STOP and `/ptp:plan` recommendation are suppressed — the orchestrator
  continues to Phase B. The subagent's branch guard is a no-op (HEAD already on branch).
- Relay the brainstorm result.

**Brainstorm-gate:**
- After Phase A, read `openspec/changes/<id>/brainstorm.md`. If missing → STOP (brainstorm failed,
  do not enter review). Report the brainstorm phase result.

**Phase B — review (the `/ptp:review-brainstorm-full` flow):**
- Invoke `ptp-run-at-model` at `opus.high` to run the `ptp-review-brainstorm-full` skill over the
  allocated change id. Pass the already-resolved `codex.mode`. The subagent's branch guard is a
  no-op (HEAD already on branch). The subagent's change-folder existence check passes (brainstorm.md
  was just written).
- Relay the review terminal state.

**Terminal report:**
- Phase A result + Phase B terminal state.
- On green (`BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED`): recommend `/ptp:plan <change-id>`.
- On Phase A gate-stop: report brainstorm failure, recommend `/ptp:brainstorm <change-id>` to debug.
- On review cap: report the cap, recommend fixing open findings then re-running
  `/ptp:review-brainstorm-full <change-id>`.

### Codex.mode handling

`codex.mode` is resolved once up front (outer session). It is threaded through to the review phase
so the review subagent does not need to re-resolve it. Consistent with how `/ptp:full` resolves
`codex.mode` once up front and each phase applies the pre-resolved decision.

### Model/effort

Both phases run at `opus.high` via `ptp-run-at-model` (matching their standalone counterparts).
No `effort.md` is read for brainstorm-full — this is a brainstorm-phase command, not an apply
command. No effort gate; if the session is below `opus.high`, note a reminder but do not stop.

## Risks & edge cases

- **Brainstorm subagent overloaded/fails:** The brainstorm-gate catches a missing `brainstorm.md`
  and STOPs before review, so the review phase is never entered with a nonexistent brainstorm.
- **Codex missing in `required` mode:** Caught in outer preconditions before any work is done.
- **Change id collision:** The id is allocated per `ptp-change-selector` §4, which scans both active
  and archived folders — no collision risk.
- **Re-running with the same request (free-text):** A new epic is allocated each time (since the
  prior folder exists). Pass the fully-formed id to re-run on an existing change:
  `/ptp:brainstorm-full <id>` preserves the id verbatim, same as `/ptp:brainstorm`.
- **Re-running with a fully-formed id:** The id is preserved verbatim. The brainstorm phase will
  overwrite the existing `brainstorm.md` and the review phase runs fresh on it.
- **Review phase iteration cap hit:** The command surfaces `ITERATION CAP REACHED` or
  `PHASE 2 ITERATION CAP REACHED`, recommends fixing and re-running `/ptp:review-brainstorm-full`.
  The brainstorm.md written in Phase A is preserved — nothing is lost.

## Impact

- **Affected spec:** `openspec/specs/review-brainstorm/spec.md` — new requirements section.
- **Backwards-compatibility:** fully additive; no existing command or skill is modified.
- **Telemetry / docs / migration:** README.md is updated by this change — `/ptp:brainstorm-full` is
  added to the brainstorm pipeline section after `/ptp:review-brainstorm-full`. No migration needed.

## Success criteria

- `commands/brainstorm-full.md` and `skills/ptp-brainstorm-full/SKILL.md` exist and follow the
  thin-command / rich-skill pattern.
- Running `/ptp:brainstorm-full <request>` produces a `brainstorm.md` and runs the dual-reviewer loop
  without a manual re-invocation.
- On green terminal state, the command recommends `/ptp:plan <change-id>`.
- If brainstorm fails (no `brainstorm.md`), the command STOPs before review.
- `codex.mode = required` + missing codex STOPs in the outer preconditions with no work done.
- `openspec validate 0015_01_brainstorm-full-command --strict` passes.

## Source

`openspec/changes/0015_01_brainstorm-full-command/brainstorm.md`
