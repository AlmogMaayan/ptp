# Proposal — 0007_01 brainstorm commands run at model

## Why

`/ptp:brainstorm` and `/ptp:brainstorm-only` do high-judgment creative work (Superpowers brainstorming:
options, tradeoffs, design depth) but run it at whatever model/effort the session happens to be on. The
shared `ptp-run-at-model` skill (epic `0005`, slice `0005_01`) lets a command run its work
deterministically in a sub-context at a caller-named target; slices `0005_01`…`0005_05` adopted it
across archive/master/plan/review/apply, but the two brainstorm commands were never wired in. This
slice adopts it so both brainstorm commands run at `opus.high` automatically — the direct analogue of
`0005_03`, which wired `plan`/`plan-multiple` at `opus.high`.

## What Changes

- `commands/brainstorm.md` runs its brainstorm work (load context → Superpowers brainstorming → options
  + recommendation → persist `openspec/changes/<id>/brainstorm.md` → STOP) in a single foreground
  `opus.high` subagent via `ptp-run-at-model`, instead of running it at the in-session model. Its
  "Branch safety (first step)" `ptp-branch-guard` preamble **and** its step-1 change-id allocation stay
  in the **outer** session, before the spawn.
- `commands/brainstorm-only.md` runs its brainstorm work in a single foreground `opus.high` subagent via
  `ptp-run-at-model`. It is **epic-less** (allocates no change id), so its **only** outer-session
  precondition is the "Branch safety (first step)" `ptp-branch-guard` preamble; everything else runs in
  the subagent.
- **Rewrite the interactive clarifying-question step in both commands to autonomous-assumption mode.**
  The subagent is non-interactive — it cannot ask the user clarifying questions mid-run. `brainstorm`
  step 4 and `brainstorm-only` step 3 ("Ask only the clarifying questions you truly need… Use
  AskUserQuestion when there are 2-4 discrete choices") are rewritten so the brainstorm **documents
  reasonable assumptions inline instead of pausing to ask**, exactly the autonomous contract
  `/ptp:plan` / `/ptp:plan-multiple` already run under.
- `skills/ptp-run-at-model/SKILL.md`: add row(s) to the "Which commands use this skill" table for
  `brainstorm` and `brainstorm-only` at target `opus.high` under slice `0007_01`.
- Extend the `run-at-model` spec capability with an ADDED requirement that `brainstorm`/`brainstorm-only`
  run at `opus.high` via `ptp-run-at-model` (with scenarios).
- Bump the plugin version in **both** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`
  from `0.1.14` to `0.1.15`.

## Context

`commands/brainstorm.md` begins with a "Branch safety (first step)" section
(`commands/brainstorm.md:14-16`) that runs the `ptp-branch-guard` preamble, then performs steps 1–8:
pick the change id (step 1), load context (step 2), invoke Superpowers brainstorming (step 3), **ask
clarifying questions interactively (step 4)**, present options (step 5), recommend (step 6), persist
`openspec/changes/<id>/brainstorm.md` (step 7), STOP (step 8). `commands/brainstorm-only.md` is
structurally symmetric but **epic-less**: "Branch safety (first step)" (`commands/brainstorm-only.md:14-16`),
then load context (step 1), invoke Superpowers brainstorming (step 2), **ask clarifying questions
interactively (step 3)**, present options (step 4), recommend (step 5), persist
`openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` (step 6), STOP (step 7). Both run their work at
the session's incidental model/effort, and both contain an interactive AskUserQuestion step.

Slice `0005_01` introduced the shared `ptp-run-at-model` skill (`skills/ptp-run-at-model/SKILL.md`,
`openspec/specs/run-at-model/spec.md`): the outer session runs cheap abort-preconditions + the
`ptp-branch-guard` preamble first (a subagent cannot launch the `ptp-branch-prep` Workflow — one-level
nesting), then spawns one foreground Agent-tool subagent at the caller's `model` with effort injected as
a prompt directive, and relays the subagent's terminal result. The skill's contract explicitly states
that **any step requiring an in-conversation user confirmation must run in the outer session and must
NOT be attempted inside the non-interactive subagent**. Slice `0005_03` adopted the skill for
`plan`/`plan-multiple` at `opus.high`, already running them under a "no clarifying questions — document
assumptions" autonomous contract. This slice does the same for the brainstorm pair, which additionally
requires rewriting their still-interactive clarifying-question step.

## Goals

- `/ptp:brainstorm` runs its brainstorm work (steps 2–8) in a single foreground `opus.high` subagent via
  `ptp-run-at-model`, regardless of the session model; the persisted `brainstorm.md`, the options +
  recommendation, the STOP semantics, and the final report are unchanged in substance.
- `/ptp:brainstorm-only` runs its brainstorm work (steps 1–7) in a single foreground `opus.high`
  subagent via `ptp-run-at-model`; outputs unchanged in substance.
- Both commands' interactive clarifying-question step is rewritten to autonomous-assumption mode (no
  AskUserQuestion in the subagent; assumptions documented inline in the brainstorm).
- The outer branch guard runs before the spawn for both; for `brainstorm`, the step-1 id allocation also
  stays outer; for `brainstorm-only` (epic-less) only the branch guard is outer. The subagent's own
  branch guard is a documented no-op that must not launch `ptp-branch-prep`.
- `ptp-run-at-model`'s "Which commands use this skill" table records `brainstorm`/`brainstorm-only` at
  `opus.high` under slice `0007_01`.
- The `run-at-model` capability records the brainstorm/brainstorm-only `opus.high` behavior.

## Non-goals

- Migrating any other command (archive/master `0005_01`, deploy trio `0005_02`, plan `0005_03`, review
  family `0005_04`, apply `0005_05` are all already done or out of scope).
- Any change to the `ptp-run-at-model` skill's **mechanism** — this slice only adopts it and adds
  documentation table rows.
- Changing what `brainstorm`/`brainstorm-only` produce, their required output locations
  (`openspec/changes/<id>/brainstorm.md` vs `openspec/brainstorms/...`), their hard rules, or their STOP
  semantics. Only the executing model changes, plus the interactive→autonomous rewrite required to make
  wrapping safe.

## Alternatives considered

1. **Adopt `ptp-run-at-model` at `opus.high` in both commands and rewrite the interactive step to
   autonomous mode (chosen).** Keep each command's "Branch safety (first step)" (and, for `brainstorm`,
   step-1 id allocation) in the outer session; wrap the rest at `opus.high`; rewrite the
   clarifying-question step to document assumptions. Tradeoff: a small consistent edit reusing the
   `0005_01` contract, with one substantive piece (the autonomous rewrite). Reversible (revert command
   edits + SKILL rows + spec delta + version), smallest blast radius. Won because it matches the epic
   pattern AND respects the non-interactive subagent constraint.
2. **Wrap only `/ptp:brainstorm`, leave `/ptp:brainstorm-only` in-session.** Tradeoff: half the work.
   Rejected — both brainstorm entry points are equally high-judgment, and `brainstorm-only`'s outer
   split is actually *simpler* (only the branch guard is outer), so there is no complexity saving from
   skipping it.
3. **Wrap verbatim without rewriting the interactive clarifying-question step.** Tradeoff: avoids the
   rewrite. Rejected — the subagent is non-interactive; an AskUserQuestion step inside it would hang or
   be silently dropped. The clarifying questions are *discovered during* the brainstorm (they depend on
   its content), so they cannot be pre-asked in the outer session either; the only correct resolution is
   autonomous mode. The rewrite is mandatory, not optional.
4. **MODIFY `0005_03`'s plan requirement to also name the brainstorm commands instead of ADDing a new
   requirement.** Rejected — it would couple this delta to already-archived requirement text and muddy
   provenance. ADDing a parallel requirement keeps the slice independently archivable, matching the
   established `0005_*` delta style.

## Design

See `design.md` for the full drill-down (including the outer/subagent split and the nesting analysis).
Summary:

- **`commands/brainstorm.md`:** the outer session keeps "Branch safety (first step)" (`ptp-branch-guard`)
  and step 1 (change-id allocation — cheap, never a guaranteed abort, and it feeds the branch name). It
  then invokes `ptp-run-at-model` at `opus.high`; the subagent runs steps 2–8 (load context, Superpowers
  brainstorming **in autonomous mode**, options + recommendation, persist
  `openspec/changes/<id>/brainstorm.md`, STOP + report). Step 4's interactive clarifying-question
  instruction is rewritten to autonomous-assumption mode.
- **`commands/brainstorm-only.md`:** the outer session keeps **only** "Branch safety (first step)" (it
  is epic-less — no id allocation). It then invokes `ptp-run-at-model` at `opus.high`; the subagent runs
  steps 1–7 (load context, Superpowers brainstorming **in autonomous mode**, options + recommendation,
  persist `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`, STOP + report). Step 3's interactive
  clarifying-question instruction is rewritten to autonomous-assumption mode.
- **Autonomous rewrite:** in both commands, replace "Ask only the clarifying questions you truly need…
  Use AskUserQuestion…" with "make reasonable assumptions instead of pausing to ask; document those
  assumptions inline in the brainstorm" — the same contract `/ptp:plan` runs under. This is the
  load-bearing change that makes wrapping in a non-interactive subagent correct.
- **Nesting (trivially safe):** neither command's work spawns an Agent or launches a Workflow — it only
  invokes `superpowers:brainstorming` inline (a Skill call, not a sub-context) and writes a file. The
  outer branch guard means the subagent's own guard is a documented no-op that must NOT launch
  `ptp-branch-prep`. Same as `/ptp:plan`, which "spawns nothing — it only invokes Skills inline".
- **SKILL table:** add `brainstorm`/`brainstorm-only` rows at `opus.high` under slice `0007_01` to the
  "Which commands use this skill" documentation roadmap table.
- **Spec delta:** ADDED requirement to `run-at-model` for brainstorm/brainstorm-only at `opus.high`,
  with scenarios.
- **Version:** bump both manifests `0.1.14 → 0.1.15`.

## Risks & edge cases

- **The autonomous rewrite is done incompletely** (highest likelihood / highest impact). If the
  AskUserQuestion / "ask clarifying questions" wording survives anywhere in the wrapped work, the
  subagent could hang or silently drop the step. Mitigation: the rewrite is an explicit task per command;
  a verification task confirms no interactive clarifying-question instruction remains inside the wrapped
  steps, and a spec scenario asserts the subagent documents assumptions instead of asking.
- **Branch guard accidentally moved inside the wrap.** Then the subagent on `master` could not cut the
  branch and would write onto master or fail. Mitigation: "Branch safety (first step)" stays in the outer
  session verbatim; a verification task confirms it precedes the `ptp-run-at-model` invocation.
- **`brainstorm`'s step-1 id allocation moved inside the wrap.** The branch guard (on `master`) reads the
  allocated id to name the branch, so the id allocation must remain outer. Mitigation: a verification
  task confirms step 1 stays outer for `brainstorm`. (`brainstorm-only` has no id allocation.)
- **Relay swallows a STOP.** A brainstorm that cannot proceed (e.g. the Superpowers skill is unavailable
  and the fallback also fails) must surface as the subagent's terminal state, not a false success.
  Mitigation: rely on the `0005_01` relay contract; the spec asserts the report is relayed verbatim in
  meaning.
- **Version drift between manifests.** Both must end at `0.1.15`. Mitigation: a verification task
  confirms both manifests carry `0.1.15`.
- **Effort is advisory.** Effort-as-prompt-directive is a soft hint (same limitation `ptp-full-run`
  accepts); `opus.high` for brainstorming is appropriate but not a hard guarantee.

## Impact

- **Affected specs:** extends capability `run-at-model` (`openspec/specs/run-at-model/spec.md` after
  archive) with one ADDED requirement for brainstorm/brainstorm-only. No other spec changes.
- **Affected code/docs:** `commands/brainstorm.md`, `commands/brainstorm-only.md`,
  `skills/ptp-run-at-model/SKILL.md` (table rows only), `.claude-plugin/plugin.json`,
  `.claude-plugin/marketplace.json`.
- **Backwards compatibility:** N/A — pre-production plugin. Outputs of `brainstorm`/`brainstorm-only`
  are unchanged in substance; the executing model changes and clarifying questions become documented
  assumptions instead of interactive prompts.
- **Docs:** no README Skills-table change (the `ptp-run-at-model` row was added by `0005_01`); this slice
  only adopts the existing skill and adds its roadmap-table rows.
- **Versioning:** `0.1.14 → 0.1.15` in both manifests.

## Success criteria

- `commands/brainstorm.md` invokes `ptp-run-at-model` at `opus.high`, keeps "Branch safety (first step)"
  and step-1 id allocation in the outer session, no longer relies on the in-session model for steps 2–8,
  and its clarifying-question step is rewritten to autonomous-assumption mode (no AskUserQuestion).
- `commands/brainstorm-only.md` invokes `ptp-run-at-model` at `opus.high`, keeps **only** "Branch safety
  (first step)" in the outer session (epic-less), no longer relies on the in-session model for steps 1–7,
  and its clarifying-question step is rewritten to autonomous-assumption mode (no AskUserQuestion).
- `skills/ptp-run-at-model/SKILL.md`'s "Which commands use this skill" table has row(s) for `brainstorm`
  and `brainstorm-only` at `opus.high` under slice `0007_01`.
- The `run-at-model` spec delta adds the brainstorm/brainstorm-only-at-`opus.high` requirement with
  scenarios, in the `0005_03` delta format.
- Both manifests carry version `0.1.15`.
- `npx -y openspec validate 0007_01_brainstorm-run-at-model --strict` passes.

## Source

- `E:/git/AlmogMaayan/ptp/openspec/changes/0007_01_brainstorm-run-at-model/brainstorm.md`
- Part of epic `0007`. Direct analogue of archived slice
  `openspec/changes/archive/2026-06-14-0005_03_plan-commands-run-at-model/` (which wired
  `plan`/`plan-multiple` at `opus.high`). Foundation skill: `skills/ptp-run-at-model/SKILL.md` (from
  `0005_01`).
