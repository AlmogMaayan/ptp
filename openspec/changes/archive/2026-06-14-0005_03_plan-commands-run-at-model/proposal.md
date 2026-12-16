# Proposal — 0005_03 plan commands run at model

## Why

`/ptp:plan` and `/ptp:plan-multiple` do high-judgment planning work (autonomous brainstorming,
writing-plans, faithful OpenSpec transcription) but run it at whatever model/effort the session
happens to be on. The epic's shared `ptp-run-at-model` skill (slice `0005_01`) lets a command run
its work deterministically in a sub-context; this slice adopts it so both planning commands run at
`opus.high` automatically.

## What Changes

- `commands/plan.md` runs its planning work in a single foreground `opus.high` subagent via
  `ptp-run-at-model`, instead of running steps 2–6 at the in-session model.
- `commands/plan-multiple.md` runs its decompose-and-delegate work in a single foreground
  `opus.high` subagent via `ptp-run-at-model`.
- Both keep their existing "Branch safety (first step)" `ptp-branch-guard` preamble in the **outer**
  session, before the spawn (both are write-capable).
- `plan-multiple` documents explicitly that its per-slice `ptp:plan` delegation inside the subagent
  is an **inline Skill invocation, not an Agent/Workflow spawn** — so it is *not* a forbidden second
  nesting level.
- Extend the `run-at-model` spec capability with a requirement that `plan`/`plan-multiple` run at
  `opus.high` via `ptp-run-at-model` (ADDED requirement + scenarios).
- Bump the plugin patch version in **both** `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` (patch-from-current at apply time — not hardcoded).

## Context

`commands/plan.md` begins with a "Branch safety (first step)" section (`commands/plan.md:17-19`) that
runs the `ptp-branch-guard` preamble, then performs steps 1–6 (pick change id, run Superpowers
brainstorming + writing-plans, author the OpenSpec artifacts, validate, write `effort.md` and
`TLDR.md`, STOP). `commands/plan-multiple.md` runs the same branch-guard preamble once up front
(`commands/plan-multiple.md:22-24`), then decomposes an oversized change and invokes the `ptp:plan`
skill once per slice. Both run their work at the session's current model/effort.

Slice `0005_01` introduced the shared `ptp-run-at-model` skill
(`openspec/changes/0005_01_shared-run-at-model-skill/design.md`,
`.../specs/run-at-model/spec.md`): the outer session runs cheap abort-preconditions + the
`ptp-branch-guard` preamble first (a subagent cannot launch the `ptp-branch-prep` Workflow —
one-level nesting), then spawns one foreground Agent-tool subagent at the caller's `model` with
effort injected as a prompt directive, and relays the subagent's terminal result. `0005_01` already
adopted it for archive/master at `sonnet.medium`; this slice adopts it for the two planning commands
at `opus.high`.

## Goals

- `/ptp:plan` runs steps 2–6 in a single foreground `opus.high` subagent via `ptp-run-at-model`,
  regardless of the session model; the artifacts, validation, STOP semantics, and final report are
  unchanged.
- `/ptp:plan-multiple` runs its decomposition + per-slice `ptp:plan` delegation in a single
  foreground `opus.high` subagent via `ptp-run-at-model`; outputs unchanged.
- The outer branch guard runs before the spawn for both commands; the subagent's own branch guard is
  a documented no-op.
- The `plan-multiple` nesting interaction is documented so the apply step keeps the per-slice
  `ptp:plan` delegation inline.
- The `run-at-model` capability records the plan/plan-multiple `opus.high` behavior.

## Non-goals

- Migrating the deploy trio (`0005_02`), archive/master (`0005_01`), the review family (`0005_04`),
  or `apply` (`0005_05`).
- Any change to the `ptp-run-at-model` skill itself — this slice only adopts it.
- Changing what `plan`/`plan-multiple` produce, their required sections, their hard rules, the
  per-slice apply order, or the fall-back-to-single-plan logic.

## Alternatives considered

1. **Adopt `ptp-run-at-model` at `opus.high` in both commands (chosen).** Keep each command's
   "Branch safety (first step)" + cheap abort-preconditions in the outer session, wrap the rest at
   `opus.high`. Tradeoff: small consistent edit reusing the `0005_01` contract; must split
   preconditions correctly and document the nesting. Reversible (revert two edits + spec delta +
   version), smallest blast radius. Won because it matches the epic pattern.
2. **Wrap only `/ptp:plan`, leave `/ptp:plan-multiple` in-session.** Tradeoff: avoids the nesting
   reasoning. Rejected — the epic wants deterministic planning model for *both* entry points, and
   `plan-multiple` (decomposition) is the higher-judgment command that most benefits from
   `opus.high`; the nesting is provably safe and cheap to document.
3. **Background Workflow per command instead of a foreground Agent.** Tradeoff: reuses workflow
   plumbing. Rejected for the same reasons `0005_01` rejected it (non-interactive, fan-out-oriented,
   collides with one-level nesting since `plan-multiple` already orchestrates). This slice must not
   re-litigate the skill's mechanism — only adopt it.

## Design

See `design.md` for the full drill-down (including the nesting analysis). Summary:

- **`commands/plan.md`:** the outer session keeps "Branch safety (first step)" (`ptp-branch-guard`)
  and step 1 (change-id allocation — cheap, and it feeds the branch name). It then invokes
  `ptp-run-at-model` at `opus.high`; the subagent runs steps 2–6 (Superpowers brainstorming +
  writing-plans, OpenSpec artifact authoring, `openspec validate --strict`, `effort.md`, `TLDR.md`)
  and returns the standard report. `plan` has **no guaranteed-abort precondition** (a missing
  brainstorm auto-runs inline, it does not stop), so nothing else needs to stay outer.
- **`commands/plan-multiple.md`:** the outer session keeps "Branch safety (first step)", the epic
  allocation, and the step-1 **"implementation already started" STOP** (a guaranteed abort — must run
  outer so a STOP never spawns a subagent). It then invokes `ptp-run-at-model` at `opus.high`; the
  subagent runs the decomposition, the split-or-fall-back decision, the monolithic-plan deletion (if
  applicable), and the **per-slice `ptp:plan` Skill invocations**, then returns the report.
- **Nesting (load-bearing):** inside the `opus.high` subagent, `plan-multiple` neither launches a
  Workflow (the branch guard already ran in the outer session, so the subagent's guard no-ops) nor
  spawns an Agent (each per-slice `ptp:plan` is an **inline Skill invocation in the same context**,
  like calling `superpowers:brainstorming` — not a sub-context). So no second nesting level is
  created and the command wraps cleanly. This is stated explicitly so apply does not "fix" the
  per-slice delegation by spawning agents.
- **Spec delta:** ADDED requirement to `run-at-model` for plan/plan-multiple at `opus.high`, with
  scenarios.
- **Version:** patch bump in both manifests, from whatever is current at apply time (not hardcoded —
  merge order across `0005_*` is undetermined).

## Risks & edge cases

- **Apply mistreats the per-slice `ptp:plan` delegation as a nested spawn** (highest likelihood).
  Mitigation: explicit nesting analysis in `design.md`, a spec scenario, and a tasks note that
  per-slice planning is an inline Skill call and must stay inline in the subagent.
- **A guaranteed abort spawns a subagent anyway.** `plan-multiple`'s "implementation already started"
  STOP must run outer, before the spawn. Mitigation: tasks/design pin it outside the wrap. `plan` has
  no such precondition.
- **Branch guard accidentally moved inside the wrap.** Then the subagent on `master` could not cut the
  branch and would write onto master or fail. Mitigation: "Branch safety (first step)" stays in the
  outer session verbatim; a verification task confirms it precedes the `ptp-run-at-model` invocation.
- **Relay swallows a STOP.** `plan-multiple`'s partial-apply STOP, or a validation failure that forces
  a direction change, must surface as a refusal, not success. Mitigation: rely on the `0005_01` relay
  contract; the spec asserts the report is relayed verbatim in meaning.
- **Version collision at merge.** Two slices bumping the manifest can collide. By bumping from-current
  (not hardcoding), each edit applies cleanly regardless of order; the reviewer confirms both
  manifests match post-merge.
- **Effort is advisory.** Effort-as-prompt-directive is a soft hint (same limitation `ptp-full-run`
  accepts); `opus.high` for planning is appropriate but not a hard guarantee.

## Impact

- **Affected specs:** extends capability `run-at-model`
  (`openspec/specs/run-at-model/spec.md` after archive) with one ADDED requirement for
  plan/plan-multiple. No other spec changes.
- **Backwards compatibility:** N/A — pre-production plugin. Outputs of `plan`/`plan-multiple` are
  unchanged; only the executing model changes.
- **Docs:** no README Skills-table change (the skill row was added by `0005_01`); this slice only
  adopts the existing skill.
- **Versioning:** patch bump in both manifests, from current at apply time.

## Success criteria

- `commands/plan.md` invokes `ptp-run-at-model` at `opus.high`, keeps "Branch safety (first step)"
  and step-1 id allocation in the outer session, and no longer relies on the in-session model for
  steps 2–6.
- `commands/plan-multiple.md` invokes `ptp-run-at-model` at `opus.high`, keeps "Branch safety (first
  step)" and the "implementation already started" STOP in the outer session, and documents that the
  per-slice `ptp:plan` delegation is an inline Skill call (not a nested spawn).
- `design.md` contains the explicit nesting analysis.
- The `run-at-model` spec delta adds the plan/plan-multiple-at-`opus.high` requirement with
  scenarios, in the `0005_01` delta format.
- Both manifests have their patch version bumped by one from whatever was current at apply time.
- `npx -y openspec validate 0005_03_plan-commands-run-at-model --strict` passes.

## Source

- `openspec/changes/0005_03_plan-commands-run-at-model/brainstorm.md`
- Depends on `0005_01_shared-run-at-model-skill`. Part of epic `0005` — splitting "wrap ptp commands
  to run at a deterministic model+effort via a spawned subagent" into slices `0005_01`…`0005_05`;
  this is the plan slice (`0005_03`), adopting the foundation skill from `0005_01` for the two
  planning commands.
