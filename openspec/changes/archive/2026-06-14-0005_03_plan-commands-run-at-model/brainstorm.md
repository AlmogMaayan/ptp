# Brainstorm — 0005_03 plan commands run at model

> Autonomous brainstorm (invoked from `/ptp:plan`). No clarifying questions were asked; ambiguities
> are resolved with the most reasonable interpretation and recorded under **Assumptions**.

## Context

Slice `0005_01_shared-run-at-model-skill` (already planned) introduces a shared single-source-of-truth
skill `ptp-run-at-model`. Its contract: the **outer** session runs the command's cheap,
abort-guaranteeing preconditions and (for write-capable commands) the `ptp-branch-guard` preamble
**first** — because a subagent cannot launch the `ptp-branch-prep` **Workflow** (one-level nesting) —
then `ptp-run-at-model` spawns **exactly one foreground subagent** via the Agent tool at the
caller-named `model`, with effort injected as a **prompt directive** (mirroring
`workflows/ptp-full-run.js` `effortDirective`: `xhigh`/`high`/`medium`/`low`, unknown→`high`); the
session blocks, then relays the subagent's terminal result (`completed` / `refused` /
`needs-human-action`) verbatim in meaning. See
`openspec/changes/0005_01_shared-run-at-model-skill/design.md` and
`openspec/changes/0005_01_shared-run-at-model-skill/specs/run-at-model/spec.md`.

This slice (`0005_03`) adopts that skill in the two planning commands:

- `commands/plan.md` — translates a Superpowers plan into OpenSpec `proposal.md` / `design.md` /
  `tasks.md` / spec deltas / `effort.md` / `TLDR.md`, then validates. Its first write-affecting step is
  the "Branch safety (first step)" `ptp-branch-guard` preamble (`commands/plan.md:17-19`). It is
  autonomous end-to-end and STOPs without implementing.
- `commands/plan-multiple.md` — decomposes an oversized change into independently-shippable slices and
  invokes the `ptp:plan` **skill** per slice. It also runs the `ptp-branch-guard` preamble once up
  front (`commands/plan-multiple.md:22-24`), and the per-slice `/ptp:plan` runs re-run the guard as a
  no-op once HEAD is on the branch.

Today both commands run their work at whatever model/effort the session happens to be on. Planning is
high-judgment work (autonomous brainstorming + writing-plans + faithful OpenSpec transcription), so the
epic's intent is to pin these two commands to `opus.high` deterministically — which requires a
sub-context, exactly what `ptp-run-at-model` provides.

## Goals

- `/ptp:plan` runs its planning work in a single foreground `opus.high` subagent via
  `ptp-run-at-model`, regardless of the session's current model/effort.
- `/ptp:plan-multiple` runs its decompose-and-delegate work in a single foreground `opus.high`
  subagent via `ptp-run-at-model`.
- Both commands keep their existing autonomous end-to-end behavior and outputs unchanged — only *which
  model executes the work* changes. Same artifacts, same validation, same STOP semantics, same reports.
- The outer branch guard still runs **before** the spawn (both commands are write-capable), so the
  subagent never needs to (and never can) launch `ptp-branch-prep`.
- The `run-at-model` spec capability is extended to record that `plan`/`plan-multiple` run at
  `opus.high` via `ptp-run-at-model`.

## Non-goals

- Migrating the deploy trio (`0005_02`), the archive/master commands (`0005_01`), the review family
  (`0005_04`), or `apply` (`0005_05`).
- Any change to the `ptp-run-at-model` skill itself — this slice only *adopts* it. If a gap is found,
  it is a `0005_01` follow-up, not part of this slice.
- Changing what `plan`/`plan-multiple` produce, their section requirements, their hard rules, or their
  autonomous contract. Outputs are identical; execution model is the only delta.
- Changing the per-slice apply order, the epic-allocation grammar, or the fall-back-to-single-plan
  logic in `plan-multiple`.

## Alternatives considered

1. **Adopt `ptp-run-at-model` at `opus.high` in both commands (chosen).** The outer session keeps the
   existing "Branch safety (first step)" preamble plus the cheap abort-preconditions (brainstorm-doc
   discovery for `plan`; the "implementation already started?" stop for `plan-multiple`), then invokes
   `ptp-run-at-model` at `opus.high` to run the rest of the work in one foreground subagent.
   - *Tradeoff:* a small, consistent edit per command (replace the in-session execution with a wrap),
     reusing the contract already specified in `0005_01`. Risk: must get the precondition/branch-guard
     split right so a guaranteed abort never spawns, and must be explicit that `plan-multiple`'s
     per-slice `ptp:plan` skill delegation inside the subagent is *not* a forbidden nested spawn.
   - *Why it won:* it matches the epic pattern (`0005_01` did exactly this for archive/master at
     `sonnet.medium`), is reversible (revert two command edits + the spec delta + version), and has the
     smallest blast radius.

2. **Wrap only `/ptp:plan`; leave `/ptp:plan-multiple` in-session.** Tradeoff: avoids reasoning about
   the nesting interaction. Rejected: the epic's goal is deterministic planning model for *both* entry
   points, and `plan-multiple` is the more expensive, higher-judgment command (decomposition), so it is
   the one that most benefits from `opus.high`. The nesting interaction is safe (see Design) and
   documenting it is cheap.

3. **Use a background Workflow per command instead of a foreground Agent.** Tradeoff: reuses workflow
   plumbing. Rejected for the same reasons `0005_01` rejected it: a Workflow is for deterministic
   multi-agent fan-out, runs non-interactively, and collides with the one-level nesting limit
   (`plan-multiple` already orchestrates). A single foreground Agent blocks for the result and relays
   cleanly. This slice must *not* re-litigate the skill's mechanism — it only adopts it.

## Design

### Per-command edit shape

Both commands already begin with a "Branch safety (first step)" section that runs the
`ptp-branch-guard` preamble. That section **stays in the outer session** verbatim. The change is to the
*execution* of the remaining steps: instead of the outer session performing the planning steps
in-session, it invokes `ptp-run-at-model` at `opus.high` with a work description that points at the
command's own steps, and relays the result.

**`commands/plan.md`** — outer session keeps:
- "Branch safety (first step)" (`ptp-branch-guard` preamble), and
- the cheap, abort-guaranteeing precondition: the brainstorm-doc discovery in `## Preconditions`
  (locate `brainstorm.md` / general brainstorm, or decide to auto-run brainstorming inline).
  - **Note on the precondition:** none of `plan`'s preconditions is a *guaranteed abort* — when no
    brainstorm doc exists, `plan` does **not** stop; it auto-runs brainstorming inline. So the safe
    outer/inner split is: branch guard + change-id allocation (step 1) outer; everything from the
    Superpowers brainstorming/writing-plans invocations through validation, `effort.md`, and `TLDR.md`
    runs in the `opus.high` subagent. The id allocation is cheap and feeds the branch name, so it
    belongs outside with the guard.

Then the outer session invokes `ptp-run-at-model` at `opus.high`; the subagent runs steps 2–6 (the
Superpowers brainstorming + writing-plans skills, the OpenSpec artifact authoring, `openspec validate
… --strict`, `effort.md`, `TLDR.md`) and returns the final report (change id, files created, validation
result, recommended apply settings, next command). The subagent's own `ptp-branch-guard` check is a
no-op because HEAD is already on the feature branch.

**`commands/plan-multiple.md`** — outer session keeps:
- "Branch safety (first step)" (`ptp-branch-guard` preamble, run once up front), and
- the abort-guaranteeing precondition in step 1: **the "implementation already started" STOP** — if the
  target monolithic change has any checked task or matching code diff, `plan-multiple` STOPs and hands
  the decision to the user. This is a guaranteed abort and **must run in the outer session before the
  spawn**, so a STOP never wastes a subagent. Epic allocation (cheap, feeds the branch name) also stays
  outer with the guard.

Then the outer session invokes `ptp-run-at-model` at `opus.high`; the subagent runs the decomposition
(autonomous `superpowers:brainstorming`), the split-or-fall-back decision, the monolithic-plan deletion
(if applicable), and the **per-slice `ptp:plan` skill invocations**, then returns the final report.

### Nesting analysis (the load-bearing part)

`plan-multiple`'s work, when run inside the `opus.high` subagent, does two things that look like they
might breach the one-level nesting limit. They do not:

1. **The `ptp-branch-guard` preamble.** `plan-multiple` runs the guard once up front — and on `master`
   the guard launches the `ptp-branch-prep` **Workflow**. A subagent **cannot** launch a Workflow. This
   is safe *because the outer session runs the branch guard before spawning the subagent*: by the time
   the `opus.high` subagent exists, HEAD is already on the feature branch, so the subagent's branch
   guard (and every delegated `/ptp:plan`'s branch guard) is a **no-op** and never launches
   `ptp-branch-prep`. This is exactly the contract `0005_01` specifies ("branch is cut before the
   subagent runs; the subagent's own branch-guard check is a no-op"). The subagent prompt MUST state
   this explicitly so the subagent does not attempt to launch the workflow.

2. **The per-slice `ptp:plan` delegation.** `plan-multiple` invokes `ptp:plan` **once per slice**.
   Critically, this is a **Skill invocation, not an Agent/Workflow spawn** — `ptp:plan` runs *inline in
   the same context* (the subagent's context), the same way invoking `superpowers:brainstorming` runs
   inline. A Skill invocation does **not** create a new sub-context and therefore is **not** a second
   nesting level. So the subagent may run the full per-slice planning loop (N × `ptp:plan`) entirely
   inline. This MUST be stated explicitly in `design.md` and the subagent's work description so the
   apply step does not mistakenly treat per-slice plan delegation as a forbidden nested spawn and try to
   "fix" it by spawning agents.

The only thing that would break the nesting limit is if `plan-multiple`'s work spawned an *Agent* or a
*Workflow*. It does neither: branch-prep is handled outside (outer guard), and per-slice planning is an
inline Skill call. Therefore `plan-multiple` wraps cleanly under `ptp-run-at-model`, the same as the
three commands in `0005_01`.

### Spec delta

Extend the existing `run-at-model` capability (created by `0005_01`) with a new requirement: *plan and
plan-multiple run their work at `opus.high` via `ptp-run-at-model`*, with scenarios for (a) plan running
at opus.high without prompting to switch the session model, (b) plan-multiple's outer branch guard
running before the spawn so the subagent's guard no-ops, and (c) the per-slice `ptp:plan` skill
delegation inside the subagent being an inline Skill call, not a forbidden nested spawn. Use the same
`## ADDED Requirements` / `### Requirement:` / `#### Scenario:` delta format as
`0005_01/specs/run-at-model/spec.md`. (ADDED, not MODIFIED — we are adding a new requirement to the
capability, not editing `0005_01`'s requirement text.)

### Version bump

Bump the patch version in **both** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.
`0005_01` bumps `0.1.8 → 0.1.9`; the exact target number for this slice depends on merge order relative
to the other `0005_*` slices, so `tasks.md` instructs the apply step to bump from *whatever is current
at apply time* by one patch, rather than hardcoding `0.1.10`.

## Risks & edge cases

- **Apply mistreats the per-slice `ptp:plan` delegation as a nested spawn.** Highest-likelihood failure.
  Mitigation: explicit nesting analysis in `design.md` + a spec scenario + a tasks note that per-slice
  planning is an inline Skill call (not Agent/Workflow) and must stay inline in the subagent.
- **A guaranteed abort spawns a subagent anyway.** For `plan-multiple`, the "implementation already
  started" STOP must run in the outer session before the spawn. Mitigation: tasks/design pin that
  precondition outside the wrap. For `plan`, there is no guaranteed abort precondition (missing
  brainstorm → auto-run inline, not stop), so this risk is `plan-multiple`-specific.
- **Branch guard moved inside the wrap by mistake.** If the edit accidentally pushes the branch guard
  into the subagent, the subagent on `master` could not cut the branch (cannot launch the workflow) and
  would write onto master or fail. Mitigation: the "Branch safety (first step)" section stays in the
  outer session verbatim; tasks verify it precedes the `ptp-run-at-model` invocation.
- **Relay swallows a STOP.** `plan`/`plan-multiple` can STOP (e.g. `plan-multiple`'s partial-apply stop,
  or a validation failure that forces a direction change). The relay must surface those as `refused` /
  the appropriate terminal state, not as success. Mitigation: rely on the `0005_01` relay contract; the
  spec scenario asserts the report is relayed verbatim in meaning.
- **Version collision across slices.** Two slices both bumping the manifest can collide at merge. By
  not hardcoding the number (bump-from-current), each slice's edit applies cleanly regardless of order;
  the reviewer confirms both manifests match post-merge.
- **`effort` is advisory.** Effort-as-prompt-directive is a soft hint (same limitation `ptp-full-run`
  accepts). `opus.high` for planning is appropriate; no hard guarantee the subagent deliberates at that
  level, but the directive is the documented mechanism.

## Assumptions

- **A1 — `opus.high` is the right target.** The scope names it explicitly; planning is high-judgment,
  cross-cutting work, so `opus.high` matches the rubric. Recorded rather than re-derived.
- **A2 — ADDED, not MODIFIED, spec requirement.** We add a new requirement to the `run-at-model`
  capability rather than editing `0005_01`'s requirement, keeping slices independently archivable and
  avoiding a cross-slice spec edit. (`0005_01`'s requirement #6 is archive-time content for *its*
  commands; this slice adds its own requirement for plan/plan-multiple.)
- **A3 — `plan`'s preconditions are not guaranteed aborts.** Confirmed from `commands/plan.md`: missing
  brainstorm auto-runs inline. So only the branch guard + id allocation are outer; the rest is wrapped.
- **A4 — No change to `ptp-run-at-model`.** The skill already supports a caller-named `<model>.<effort>`
  target and the inline-Skill-vs-spawn distinction is already implied by its "subagent invokes the same
  underlying skill / runs the same steps" work-description clause. This slice does not edit it.
- **A5 — Version bump is patch-from-current**, not a hardcoded number, because merge order across
  `0005_*` is undetermined at plan time.

## Success criteria

- `commands/plan.md` invokes `ptp-run-at-model` at `opus.high`, keeps "Branch safety (first step)" and
  the id allocation in the outer session, and no longer relies on the in-session model to run steps 2–6.
- `commands/plan-multiple.md` invokes `ptp-run-at-model` at `opus.high`, keeps "Branch safety (first
  step)" and the "implementation already started" STOP in the outer session, and documents that the
  per-slice `ptp:plan` delegation is an inline Skill call (not a nested spawn).
- `design.md` contains the explicit nesting analysis (workflow handled by outer guard; per-slice
  `ptp:plan` is an inline Skill invocation, not a second nesting level).
- The `run-at-model` spec delta adds the plan/plan-multiple-at-`opus.high` requirement with scenarios,
  in the same delta format as `0005_01`.
- Both manifests have their patch version bumped by one from whatever was current at apply time.
- `proposal.md` records: depends on `0005_01_shared-run-at-model-skill`; part of epic `0005`.
- `npx -y openspec validate 0005_03_plan-commands-run-at-model --strict` passes.
