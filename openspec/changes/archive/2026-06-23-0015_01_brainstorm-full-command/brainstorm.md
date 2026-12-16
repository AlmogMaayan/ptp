# Brainstorm — 0015_01_brainstorm-full-command

## Request

Add a `/ptp:brainstorm-full` command and `ptp-brainstorm-full` skill that combines `/ptp:brainstorm`
and `/ptp:review-brainstorm-full` into one uninterrupted flow: brainstorm runs first, then the
dual-reviewer brainstorm-review loop (Superpowers + Codex per `codex.mode`) continues automatically
without stopping.

## Context

The current brainstorm pipeline has three distinct steps:

1. `/ptp:brainstorm` — allocates a change id, runs autonomous brainstorming, writes `brainstorm.md`.
   Stops and says "next: `/ptp:review-brainstorm-full <id>`".
2. `/ptp:review-brainstorm` (optional read-only gate) — audits `brainstorm.md` quality, PASS/WARN/FAIL.
3. `/ptp:review-brainstorm-full` — dual-reviewer inline-fix convergence loop (Superpowers + Codex),
   edits `brainstorm.md` to resolve findings, terminates in one of four states.

Today a user who wants the full brainstorm+review treatment must type two commands manually with the
same change id. This is the same friction that motivated `/ptp:full` combining `/ptp:full-plan` and
`/ptp:full-run` — the seam between those two also required a manual re-invocation with an explicit id.

## Assumptions

- `/ptp:brainstorm-full` does **not** continue into `/ptp:plan` — it stops after `review-brainstorm-full`
  and recommends `/ptp:plan <change-id>`. (Assumption: the user still wants to review the brainstorm
  artifacts before plan commences. If they want a plan too, `/ptp:full` is the one to extend, not this.)
- The brainstorm phase succeeds when `brainstorm.md` is written to `openspec/changes/<id>/`. Failure
  to write brainstorm.md is a brainstorm-gate STOP (analogous to plan-convergence gate in `/ptp:full`).
- The review phase runs per the existing `/ptp:review-brainstorm-full` contract including its
  terminal states and `codex.mode` handling — no new terminal states are introduced.
- `/ptp:brainstorm-full` is a **producer** (allocates a change id like `/ptp:brainstorm` does) and then
  an orchestrator (chains into review). This is the same producer-orchestrator role as `/ptp:full-plan`.

## Options

### Option A — Thin command, no new skill (inline orchestration)

`commands/brainstorm-full.md` directly orchestrates the two phases without a separate skill file.
No `skills/ptp-brainstorm-full/SKILL.md`.

- **What it changes:** one new command file only.
- **Risk/blast-radius:** low — small surface area, no new skill registry entry.
- **Effort:** low — just one file.
- **Reversibility:** high — one file to delete.
- **Spec interaction:** inconsistent with the command → skill delegation pattern used by
  `/ptp:full` → `ptp-full`, `/ptp:review-brainstorm-full` → `ptp-review-brainstorm-full`.
  The orchestration contract has no single source of truth.

### Option B — Command + shared skill (consistent with existing pattern) ← Recommended

`commands/brainstorm-full.md` is a thin entry point; `skills/ptp-brainstorm-full/SKILL.md` owns the
two-phase orchestration logic: codex.mode resolution, branch guard, brainstorm phase execution,
brainstorm-gate, review phase execution, terminal report.

- **What it changes:** one new command file + one new skill file + spec delta.
- **Risk/blast-radius:** low — additive only, no modifications to existing commands or skills.
- **Effort:** medium — two files, each following a well-established pattern.
- **Reversibility:** high — delete two files and the spec delta.
- **Spec interaction:** consistent with `/ptp:full`/`ptp-full`, `/ptp:review-brainstorm-full`/
  `ptp-review-brainstorm-full`, `/ptp:review-plan-full`/`ptp-review-plan-full`. Any future extension
  (e.g., a workflow variant or an iteration cap parameter) lives in the skill, not duplicated in the
  command.

### Option C — Re-use ptp-full-run workflow pattern

Over-engineering: `brainstorm-full` processes a single change id sequentially — no parallel slices,
no stateful workflow resume needed. A workflow adds infrastructure cost without benefit here.

- **What it changes:** command + skill + workflow script.
- **Risk/blast-radius:** higher — workflow infrastructure; harder to debug.
- **Effort:** high.
- **Reversibility:** lower — workflow file plus all the existing workflow machinery.
- **Spec interaction:** contradicts the principle that workflows are for multi-slice fan-out.

## Recommendation

**Option B** — command + shared skill. It follows the exact same pattern as every other dual-phase
command in the system (`/ptp:full`, `/ptp:review-brainstorm-full`, `/ptp:review-plan-full`) and adds
virtually no new concepts. The skill becomes the single source of truth for the brainstorm-full
orchestration contract.

## Surface area

- **Added:** `commands/brainstorm-full.md`
- **Added:** `skills/ptp-brainstorm-full/SKILL.md`
- **Modified:** `openspec/specs/review-brainstorm/spec.md` (new requirement: brainstorm-full command + skill)
- **No changes to:** existing commands, existing skills, workflows, agents
