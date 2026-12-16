# TLDR — 0049_03_full-apply-review-agent-effort

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** `ptp-full-apply`'s review agent stops being hardcoded to `opus` + `high` — it is
spawned at a review target derived from the story's `effort.md`, and its **fix** work runs at an effort
freshly evaluated from the actual confirmed findings, escalating once to a more capable model when those
findings demand it.

## What changes

- The workflow's review spawn reads per-story `reviewModel` / `reviewEffort` args instead of the
  literals `model: 'opus'` and `Work at **high** effort`. Omitting them reproduces today's **spawn
  model and effort level** (and never escalates) — the prompt text itself does change for every run,
  since the effort clause is now rendered through `effortDirective()` and a running-model line is added.
- The outer session derives those args from the story's `effort.md`: the model floored at `sonnet`, the
  effort floored at `high`. A missing `effort.md` still means `opus.high`.
- The review agent evaluates a fix target (via `0049_01`'s fix-scoped `/ptp:effort` mode) once each
  phase's confirmed finding set is frozen, and adopts its **effort** half for that phase's fix work.
- If the fix target names a **more capable model** than the agent is running on, the agent makes no
  edit and reports it; the workflow re-spawns that story's review **once** at that model. A second
  escalation halts rather than looping.
- The fast-mode rules that cited the removed hardcode are re-based: the Opus-only note now uses one
  condition for both prompts, and the preflight's non-opus check reads the union of resolved targets.
- `commands/full-plan.md` gets a one-sentence clarification only — it runs no apply stage.

## Surface area

**Files**
- `workflows/ptp-full-apply.js` — modified — review target from args, escalation re-spawn, schema and
  third timing entry.
- `agents/ptp-review.md` — modified — drops "always work at high effort"; adds fix-target evaluation,
  model dispatch, and three return-contract fields.
- `commands/full-apply.md` — modified — advertising, `stories` derivation, launch snippet, preflight pin.
- `commands/full.md` — modified — preflight pin justification, `stories` build, model/effort posture.
- `commands/full-plan.md` — modified — one clarifying sentence; no behavior change.
- `skills/ptp-full-apply/SKILL.md` — modified — description, both handoff snippets, gate, resume note.
- `skills/ptp-full/SKILL.md` — modified — posture paragraph, Phase-B `stories` build, launch snippet.
- `README.md` — modified — one sentence about how review runs.
- `openspec/changes/0049_03_.../specs/full-apply-review-target/spec.md` — added — new capability.
- `openspec/changes/0049_03_.../specs/fast-mode/spec.md` — added — three MODIFIED requirements.
- `openspec/changes/0049_03_.../specs/telemetry/spec.md` — added — one MODIFIED requirement (the
  two-call timings scenario is narrowed and a three-call companion added; the byte-identity clause is
  re-scoped to telemetry's own footprint).

**Classes / components**
- None.

**Methods / functions**
- `effortDirective(effort)` — reused unchanged, now also rendering the review prompt's effort clause.
- `fastNote()` — unchanged body; its review-prompt append condition gains the Opus-only test.
- `mintRunId(label, tStart)` / `telemetryNote(runId)` / `nowIso()` — reused unchanged by the escalated
  spawn.

**Models / data**
- `stories` entry — `{ id, model, effort }` → `{ id, model, effort, reviewModel, reviewEffort }`.
- `REVIEW_SCHEMA` — `terminalState` enum gains `FIX_TARGET_ESCALATION`; optional `fixTarget` (string)
  and `fixTargetHonored` (boolean) added.
- Per-story result record — gains `reviewEscalatedFrom`; `timings` holds three entries for an escalated
  story.
- `APPLY_SCHEMA` and the `{ results, halted, total }` return shape — unchanged.
