<!-- materialized from prompt.md by /ptp:full -->
# Prompt

## Understanding

`/ptp:full` gains a brainstorm phase that runs before the plan phase. Today `/ptp:full` is two phases: Phase A plans (delegating to the `/ptp:full-plan` flow, i.e. `plan-multiple` + per-slice `review-plan-full`) and Phase B applies (`ptp-full-apply`). After this change it becomes three phases, in order:

1. **Phase 0 — brainstorm (new):** run the `/ptp:brainstorm-full` flow (`skills/ptp-brainstorm-full/SKILL.md`): explore the request into `openspec/changes/<id>/brainstorm.md`, then run the dual-reviewer brainstorm review (`ptp-review-brainstorm-full`, Claude then Codex by default) until it converges. This runs once per change (the whole epic), not once per slice.
2. **Phase A — plan:** unchanged, except `plan-multiple` now always finds a reviewed `brainstorm.md` as its richest decomposition input (its beat-1 gather already reads it).
3. **Phase B — apply:** unchanged.

This is scoped to `/ptp:full` only. `/ptp:full-plan` (which shares the same owning skill, `skills/ptp-full/SKILL.md`, and literally IS "Phase A" when invoked standalone) is explicitly NOT changed by this request — it keeps running Phase A step 0 (the `prompt.md`→`brainstorm.md` verbatim-copy materialization) exactly as today, since it has no new brainstorm phase in front of it. Note this correction from earlier in the conversation: step 0's verbatim-copy mechanism becomes dead code only along `/ptp:full`'s own call path (because Phase 0 always produces a real `brainstorm.md` first, so step 0's "has `prompt.md` but no `brainstorm.md`" condition is never true by the time it runs) — it stays fully load-bearing when `/ptp:full-plan` is invoked directly. It should be left in place, not removed, in this change.

On the source of the "mission": the raw free-text request passed to `/ptp:full` is threaded directly into `brainstorm-full`'s `request` input (not read from a `prompt.md` file) — `brainstorm-full` doesn't require `prompt.md` to exist. `prompt.md`, when present (e.g. from a prior `/ptp:prompt-write`), is read as *additional* context by the underlying `/ptp:brainstorm` step (`commands/brainstorm.md` step 2), alongside `analysis.md` — it is secondary context, not the primary channel, except in the case where the command is invoked with just an id and no fresh request text, where `prompt.md` (if present) is the only textual record of the original ask.

A new brainstorm-convergence gate sits between Phase 0 and Phase A, symmetric with the existing plan-convergence gate: green states (`BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)`) let the flow proceed to Phase A; any non-green state STOPs before Phase A, Phase B is never entered.

## Assumptions

- Phase 0 runs once per change (the whole epic), not per slice.
- If the resolved folder or its epic container already holds `brainstorm.md` or `proposal.md`, Phase 0 is skipped — so re-running `/ptp:full <id>` is idempotent and never re-brainstorms.
- Scope is `/ptp:full` only; `/ptp:full-plan`, `/ptp:plan-multiple`, `/ptp:plan`, and `/ptp:full-apply` are untouched.
- Phase 0 runs at the `brainstorm` family default target (`opus.high` built in, or the resolved `models.brainstorm` config entry) via `ptp-run-at-model`; `/ptp:full` gains no new `model:` token.
- `/ptp:full` forwards `brainstorm-full`'s `scout:on|off` token (parsed and stripped alongside the existing `fast:`/`parallel:` tokens), defaulting to the `brainstorm.scout` config value when absent.
- On a non-green Phase 0 outcome, `/ptp:full` STOPs before Phase A rather than proceeding with a warning — mirroring the existing plan-convergence gate's posture.
- The existing `prompt.md`→`brainstorm.md` verbatim-copy step (Phase A step 0 in `skills/ptp-full/SKILL.md`) is left in place, unmodified — it is only made a no-op along `/ptp:full`'s call path (still load-bearing for standalone `/ptp:full-plan`), so removing it is out of scope for this change.
- The terminal report gains a Phase 0 section (brainstorm path, gate status, review-brainstorm terminal state, and its review tally) rendered before the existing plan-phase summary.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-09-27.
