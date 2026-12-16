# Proposal — 0005_02 deploy trio run-at-model

## Why

The deploy trio (`/ptp:deploy`, `/ptp:deploy-pr-approved`, `/ptp:merge-to-master`) still relies on
the soft `ptp-model-effort-check` prompt instead of the deterministic `ptp-run-at-model` mechanism
that the rest of epic 0005 adopted; migrating them is the last step that lets `ptp-model-effort-check`
be deleted, and it forces us to handle two deploy-specific wrinkles (the human-approval STOP and the
inner fix-subagent spawn) that the simpler archive/master commands did not have.

## What Changes

- `/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master` run their ship work via
  `ptp-run-at-model` at `sonnet.medium` instead of invoking `ptp-model-effort-check`.
- `/ptp:deploy`'s required-but-unmet PR approval becomes a `ptp-run-at-model` **`needs-human-action`**
  terminal state (reason + PR URL + follow-up `/ptp:deploy-pr-approved`) surfaced by the outer
  session; `/ptp:merge-to-master`'s follow-up is "re-run `/ptp:merge-to-master`".
- `ptp-deploy` degrades gracefully when run inside a run-at-model subagent: the PR-stage (step 4) and
  deploy-stage (step 8) fix loops resolve **inline** and **never spawn a nested fix subagent**; the
  git branch-cutting for `ptp/deploy-fix-*` is unchanged.
- **BREAKING (workflow-internal):** `ptp-model-effort-check` is deleted — its last consumers migrate
  in this slice. No user-facing command name changes.
- Deploy spec delta records the run-at-model wrapping, the approval relay, and the inline-fix rule.
- Plugin version bumped (assume `0.1.10`).

## Context

Epic 0005 replaces the in-session soft gate `ptp-model-effort-check` ("you're not on sonnet/medium —
switch or continue?") with `ptp-run-at-model` (`skills/ptp-run-at-model/SKILL.md`, introduced by
`0005_01_shared-run-at-model-skill`), which runs a command's work in one foreground subagent pinned
to a target model+effort, with effort injected as a prompt directive, and relays the subagent's
terminal state. Slice 0005_01 migrated `/ptp:archive`, `/ptp:archive-force`, and `/ptp:master`, and
deliberately left `commands/deploy.md` and `commands/merge-to-master.md` still referencing
`skills/ptp-model-effort-check/SKILL.md` so this slice can finish the migration and delete the skill.

The deploy trio is harder than the commands 0005_01 migrated. `commands/deploy.md` and
`commands/merge-to-master.md` invoke `ptp-model-effort-check` at step 1, then delegate to the
`ptp-deploy` skill (`skills/ptp-deploy/SKILL.md`). That skill (a) legitimately **STOPs for a human
approval** at step 5 when branch protection requires an approving review the author cannot give, and
(b) **may spawn a fix subagent** at steps 4 and 8 to resolve conflicts/CI/deploy failures. Both
behaviors collide with the one-level-nesting reality of `ptp-run-at-model`: the wrapping subagent
cannot prompt a user and cannot spawn a nested subagent.

## Goals

- All three deploy-trio commands run their work via `ptp-run-at-model` at `sonnet.medium`; none
  references `ptp-model-effort-check`.
- A required-but-unmet PR approval is surfaced to the user as a `needs-human-action` state with the
  exact follow-up command, never lost or downgraded to a success/refusal.
- `ptp-deploy` resolves fix work inline (no nested subagent) when run inside a run-at-model subagent,
  while still cutting `ptp/deploy-fix-*` branches via git.
- `skills/ptp-model-effort-check/` is deleted and no command/README/spec references it afterward.
- `npx -y openspec validate 0005_02_deploy-trio-run-at-model --strict` passes.

## Non-goals

- Re-planning or editing `ptp-run-at-model` itself (owned by 0005_01) — this slice only consumes it.
- Migrating any other commands (archive/master were done by 0005_01; plan/review/apply are later
  slices, e.g. the `effort.md`-driven 0005_05).
- Changing deploy behavior other than the wrapping, the approval relay shape, and the inline-fix
  degradation — config keys, merge method, fix-round budgets, and the merge-only mode are unchanged.
- Adding any approval/auto-approve config knob (explicitly forbidden by the deploy design).

## Alternatives considered

From `brainstorm.md`:

- **Approval STOP as `refused` (rejected).** Collapsing a required-approval STOP into `refused` loses
  the follow-up command and misleads the user into thinking deploy failed. The work is resumable by a
  human action, which is exactly what `needs-human-action` exists for. *Chosen: `needs-human-action`.*
- **Wrap deploy at a boundary that keeps the fix-spawn in the outer session (rejected).** Running the
  fix loops outside the subagent fragments the pipeline across two contexts and defeats pinning the
  whole ship to one model. *Chosen: `ptp-deploy` degrades to inline fixes inside the subagent — a
  one-paragraph graceful-degradation edit; tradeoff is a large fix runs inline at sonnet.medium, the
  same soft-quality tradeoff `ptp-run-at-model` already accepts.*
- **Let the subagent run all preconditions, even guaranteed aborts (rejected as default).** Spawning
  a doomed subagent just to refuse (e.g. `/ptp:deploy` run on master) wastes a model round-trip.
  *Chosen: the outer session runs the two cheapest guaranteed-abort checks (not on master/main; `gh`
  authenticated) first and only spawns if they pass; the subagent still re-runs the full precondition
  block as defense in depth.*
- **Keep `ptp-model-effort-check` as a dead file (rejected).** Leaves a misleading skill a future
  reader might re-wire. *Chosen: delete it once its last consumer migrates.*

## Design

See `design.md` for the full drill-down. Summary:

- **Command edits.** Each command's step 1 (`ptp-model-effort-check`) becomes a `ptp-run-at-model`
  invocation at `sonnet.medium` whose work description is the existing `ptp-deploy` invocation
  (preserving each command's start-phase/mode). `deploy-pr-approved.md`, which had no step 1, gains
  the same wrapping for parity. The outer session runs the cheap guaranteed-abort checks (not on
  master/main; `gh` authenticated) before spawning. The deploy trio's branch-guard exemption is
  unchanged: it never cuts a branch, so there is no `ptp-branch-prep` workflow in the outer session —
  only the abort-precondition.
- **Approval relay.** `ptp-deploy` step 5, on `reviewDecision` REVIEW_REQUIRED/CHANGES_REQUESTED,
  returns a `needs-human-action` payload: reason = "PR requires an approving review (you cannot
  approve your own PR)", data = PR URL, follow-up = `/ptp:deploy-pr-approved` (deploy mode) or "re-run
  `/ptp:merge-to-master`" (merge-only mode). `ptp-run-at-model` relays it verbatim.
- **Inline-fix degradation.** `ptp-deploy` steps 4 and 8 change "delegate substantial fixes to a fix
  subagent via the Agent tool" to: resolve inline when running inside a run-at-model subagent (never
  spawn a nested subagent); only an unwrapped outer-session run may optionally delegate. Git
  operations (cut `ptp/deploy-fix-*`, merge base, commit) are unchanged — git is not an Agent spawn.
- **Deletion.** Remove `skills/ptp-model-effort-check/SKILL.md` (and its directory). The README has no
  row or mention to remove (verified by grep), so the deletion needs no README edit — only a
  verifying grep.
- **Version.** Bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to `0.1.10`
  (exact number depends on merge order relative to 0005_01's `0.1.9`; apply bumps from current).

## Risks & edge cases

- **Nested-spawn regression (primary risk).** If the `ptp-deploy` step 4/8 edit is too weak, a hard
  conflict could still trigger a nested Agent spawn that fails inside the wrapping subagent.
  Mitigation: inline fixing is the default, and "never spawn a nested subagent inside a run-at-model
  subagent" is a hard rule in `ptp-deploy`. *Flagged for the orchestrator as the one place needing a
  real design decision baked into the skill text.*
- **Relay fidelity.** A `needs-human-action` downgraded to "done" by the outer session would strand a
  deploy at an unmerged PR. Mitigation: spec scenario + hard rule that the follow-up command is
  surfaced verbatim; `ptp-run-at-model` already forbids swallowing terminal states.
- **merge-only has no step 8.** `/ptp:merge-to-master` runs no deploy phase, so its only nested-spawn
  surface is the step-4 PR-stage fix loop. The inline-fix edit covers steps 4 and 8 uniformly, so no
  extra handling is needed.
- **Out-of-order apply / version drift.** If applied before 0005_01 merges, the current version is
  `0.1.8`; apply bumps from current and the reviewer reconciles the final number. Tasks assert the
  end-state (grep), not a diff from a specific base.
- **deploy-pr-approved still-missing approval.** If the approval is *still* absent when
  `/ptp:deploy-pr-approved` runs, the subagent returns `needs-human-action` (get it approved, then
  re-run `/ptp:deploy-pr-approved`) rather than refusing.

## Impact

- **Affected spec capability:** `deploy` (`openspec/specs/deploy/spec.md`) — spec delta in
  `specs/deploy/spec.md` (three MODIFIED requirements, two ADDED requirements).
- **Affected commands/skills:** `commands/deploy.md`, `commands/deploy-pr-approved.md`,
  `commands/merge-to-master.md`, `skills/ptp-deploy/SKILL.md`; `skills/ptp-model-effort-check/`
  deleted.
- **Backwards-compatibility:** N/A — pre-production plugin text; no user-facing command/flag changes.
  `ptp-model-effort-check` was an internal shared skill with no external contract.
- **Docs:** README needs no edit (no `ptp-model-effort-check` reference exists; the `ptp-run-at-model`
  row was added by 0005_01).
- **Migration:** none — pure plugin text; no runtime state.

## Success criteria

- `commands/deploy.md`, `commands/deploy-pr-approved.md`, and `commands/merge-to-master.md` each
  invoke `ptp-run-at-model` with `sonnet.medium`, and none contains `ptp-model-effort-check`.
- `deploy.md` and `merge-to-master.md` document the `needs-human-action` approval relay with the
  correct per-command follow-up; `deploy-pr-approved.md` documents the still-missing-approval relay.
- `skills/ptp-deploy/SKILL.md` documents the inline-fix degradation (no nested subagent inside a
  run-at-model subagent) at steps 4 and 8, and the step-5 `needs-human-action` payload with per-mode
  follow-ups, as hard rules.
- `skills/ptp-model-effort-check/` no longer exists; `grep -rn "ptp-model-effort-check"` over the repo
  (excluding archived/this change's own docs) returns nothing.
- Both manifests read the bumped version.
- `npx -y openspec validate 0005_02_deploy-trio-run-at-model --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0005_02_deploy-trio-run-at-model\brainstorm.md`
- Depends on: `openspec/changes/0005_01_shared-run-at-model-skill/` (design.md + specs/run-at-model/spec.md)
- Part of splitting epic 0005 (migrate ptp commands to the shared run-at-model skill); depends on
  `0005_01_shared-run-at-model-skill`.
