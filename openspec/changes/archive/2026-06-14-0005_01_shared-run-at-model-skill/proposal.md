# Proposal — 0005_01 shared run-at-model skill

## Why

ptp commands run their work at whatever model/effort the session is set to; the only guard
(`ptp-model-effort-check`) can merely *ask* the user to switch and re-run, because nothing can
change the session model in place. We want commands to run their work at a deterministic
model/effort automatically — which requires a sub-context — so we introduce the shared skill
that owns that spawn-and-relay contract.

## What Changes

- Add a new shared skill `ptp-run-at-model` that runs a command's work in a single foreground
  subagent (Agent tool) at a caller-named model, with effort injected as a prompt directive,
  then relays the subagent's result to the session.
- Adopt `ptp-run-at-model` in `archive`, `archive-force`, and `master` at `sonnet.medium`,
  replacing each command's `ptp-model-effort-check` (ask-to-switch) invocation.
- Add a new OpenSpec spec capability `run-at-model` documenting the contract.
- Add a README Skills-table entry for `ptp-run-at-model`.
- Bump the plugin version 0.1.8 → 0.1.9 in **both** `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json`.
- **Non-breaking for `deploy`/`merge-to-master`**: `ptp-model-effort-check` is left in place
  this slice (still referenced by those two); it is removed in 0005_02.

## Context

ptp wires the soft `ptp-model-effort-check` skill into five commands (`commands/archive.md:22`,
`commands/archive-force.md:30`, `commands/deploy.md:33`, `commands/merge-to-master.md:33`,
`commands/master.md:19`). That skill reads the session model/effort and, when they differ from
the recommended baseline, asks the user to run `/model …`/`/effort …` and re-run — it cannot run
the work at a different model itself, because there is no tool to change the session model
(`skills/ptp-model-effort-check/SKILL.md`).

The only way to *run* work at a chosen model is a sub-context with a `model` override. ptp already
does this for apply/review in `workflows/ptp-full-run.js`, where effort — which is **not** a
sub-context parameter — is injected as a prompt directive via an `effortDirective` mapping. There
is no single skill that owns "spawn a foreground subagent at a target model+effort and relay its
result," so every command that wants deterministic execution would otherwise restate the spawn,
the effort-directive, the branch-guard ordering, and the relay. The repo already solves this
"don't restate cross-cutting rules" problem with single-source-of-truth skills:
`skills/ptp-branch-guard/SKILL.md` (branch safety) and `skills/ptp-codex-mode/SKILL.md` (the Codex
gate). This slice adds the third such skill.

## Goals

- A new skill `ptp-run-at-model` exists that defines: outer-session ordering
  (abort-preconditions → `ptp-branch-guard` → spawn), a single foreground Agent-tool spawn at the
  caller's `model`, effort injected as a prompt directive (mirroring `ptp-full-run.js`), a
  caller-supplied target (not hardcoded per command), and a result-relay contract general enough
  to carry a structured "needs human action" terminal state.
- `archive`, `archive-force`, and `master` run their work via `ptp-run-at-model` at
  `sonnet.medium` instead of invoking `ptp-model-effort-check`.
- The behavior is documented as a new `run-at-model` spec capability and a README Skills-table row.
- Version is 0.1.9 in both manifests.

## Non-goals

- Migrating `deploy`, `deploy-pr-approved`, `merge-to-master` (slice 0005_02) — they keep using
  `ptp-model-effort-check` until then; the skill is **not** removed in this slice.
- Migrating `plan`/`plan-multiple` (0005_03), the review family (0005_04), or `apply` (0005_05).
- Changing the `full`/`full-plan`/`full-run` family (explicitly out of scope for the whole epic).
- Building deploy's actual approval-relay wiring (0005_02) — this slice only makes the relay
  contract able to express it.
- Changing what each wrapped command *does* — only *which model* runs it changes.

## Alternatives considered

1. **Make `ptp-model-effort-check` auto-switch instead of ask.** Tradeoff: smallest diff. Rejected
   because it is impossible — there is no tool to change the session model in place; only a
   sub-context can run at another model. This is the root reason the epic exists.
2. **Background Workflow per command** (the user's literal "open a workflow"). Tradeoff: matches
   the wording and reuses workflow plumbing. Rejected for single linear commands: a Workflow is
   for deterministic multi-agent fan-out, runs in the background (non-interactive — can't relay an
   approval stop cleanly), and hits the one-level nesting limit for commands that already
   orchestrate. A single foreground Agent is lighter, blocks for the result, and can surface
   interactive stops. (Decided with the user.)
3. **Inline spawn logic in each command, no shared skill.** Tradeoff: no new skill file. Rejected:
   it duplicates spawn/relay/branch-ordering across ~18 commands and will drift — the exact
   problem `ptp-branch-guard`/`ptp-codex-mode` exist to prevent.

## Design

See `design.md` for the full drill-down. Summary:

- **`skills/ptp-run-at-model/SKILL.md`** (new), mirroring the structure of `ptp-branch-guard` /
  `ptp-codex-mode`: `## Purpose`, `## Which commands use this skill`, `## The contract` (the
  ordered mechanism), `## Effort as a prompt directive` (the mapping table), `## Result relay`,
  `## Nesting caveat`, `## Hard rules`.
- **The contract (ordered):** the *outer* session (1) runs the command's cheap, abort-guaranteeing
  preconditions; (2) runs the `ptp-branch-guard` preamble if the command is write-capable (so the
  `ptp-branch-prep` Workflow — which a subagent cannot launch — happens outside); (3) spawns **one**
  foreground subagent via the Agent tool with `model` = the caller's target model and a prompt that
  (a) carries the effort directive, (b) instructs the subagent to perform the command's actual work
  (invoke the same underlying skill / run the same steps), (c) notes the subagent's own branch
  guard will no-op; (4) waits for the subagent and (5) relays its final result to the user verbatim,
  including any "needs human action" terminal state.
- **Effort directive:** mirror `workflows/ptp-full-run.js` `effortDirective(effort)`:
  `xhigh`/`high`/`medium`/`low` → the corresponding deliberation instruction; unknown → the `high`
  default text.
- **Target source:** the caller names it inline (`sonnet.medium`, `opus.high`) or as "read line 1
  of `effort.md`" (used by 0005_05). The skill parses `{model}.{effort}` only as a contract note;
  it does not hardcode targets.
- **Command edits:** in `archive.md`, `archive-force.md`, `master.md`, replace the
  `ptp-model-effort-check` step with "run this command's work via `ptp-run-at-model` at
  `sonnet.medium`," keeping every existing precondition/gate/branch-guard ordering intact.

## Risks & edge cases

- **Nesting break.** A wrapped command whose work itself spawns subagents/workflows would fail
  inside the subagent. For this slice's three commands the work is inline (archive = OpenSpec CLI,
  master = git, archive-force = `ptp-archive-force` skill) — no nesting. The caveat is documented
  for later slices (deploy trio in 0005_02).
- **Swallowed STOPs.** The relay must surface the subagent's terminal state verbatim — an archive
  gate refusal (unchecked tasks, failing validation) or `master`'s dirty-tree gate must reach the
  user as a refusal, not be reported as success. Covered by the result-relay requirement.
- **Non-interactive subagent.** The Agent-tool subagent cannot prompt the user mid-run, so any step
  needing an in-conversation confirmation (archive's review-clean / confirm-the-action steps,
  archive-force's empty/all scope-confirm STOP) must run in the outer session or be surfaced via the
  relay's `needs-human-action` state — never attempted inside the subagent. Captured in the contract
  and spec delta.
- **Branch guard ordering.** If a command spawned the subagent before cutting the branch, the
  subagent could not launch `ptp-branch-prep` and would either no-op on `master` (writing onto
  master) or fail. The contract mandates branch-guard-before-spawn in the outer session.
- **`master` exemption.** `/ptp:master` is the deliberate land-on-master command and does not run
  the branch guard; the wrap must preserve that exemption and only change the model running the
  `ptp-master` work.
- **Effort is advisory.** Effort-as-prompt-directive is a soft hint, not a hard setting; this is
  the same limitation `ptp-full-run` already accepts and is stated explicitly.

## Impact

- **Affected specs:** adds a `run-at-model` spec delta (under
  `openspec/changes/0005_01_shared-run-at-model-skill/specs/run-at-model/spec.md`), which creates the
  canonical `openspec/specs/run-at-model/spec.md` when this change is archived. No change to
  `codex-mode`, `config`, or `deploy` specs in this slice.
- **Backwards compatibility:** N/A — pre-production plugin. `deploy`/`merge-to-master` keep working
  via the still-present `ptp-model-effort-check`.
- **Docs:** README Skills-table gains a `ptp-run-at-model` row.
- **Versioning:** 0.1.8 → 0.1.9 in both manifests.

## Success criteria

- `skills/ptp-run-at-model/SKILL.md` exists and specifies the ordered contract, the effort-directive
  mapping, the caller-supplied target, the result relay, and the nesting caveat.
- `archive.md`, `archive-force.md`, `master.md` invoke `ptp-run-at-model` at `sonnet.medium` and no
  longer invoke `ptp-model-effort-check`; all their existing gates/preconditions/branch-guard
  ordering are intact.
- `skills/ptp-model-effort-check/SKILL.md` still exists (unremoved) and is still referenced by
  `deploy.md` and `merge-to-master.md`.
- `openspec/specs` gains the `run-at-model` capability after archive; the change's spec delta
  validates with `openspec validate 0005_01_shared-run-at-model-skill --strict`.
- README has a `ptp-run-at-model` Skills-table entry; both manifests read `0.1.9`.

## Source

- `openspec/changes/0005_01_shared-run-at-model-skill/brainstorm.md`
- Part of splitting "wrap ptp commands to run at a deterministic model+effort via spawned subagent"
  into epic 0005 slices `0005_01`…`0005_05`. This is the foundation slice; `0005_02` (deploy trio),
  `0005_03` (plan), `0005_04` (review family), and `0005_05` (apply) all depend on it.
