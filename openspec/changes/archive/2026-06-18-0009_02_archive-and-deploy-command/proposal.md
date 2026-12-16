# Proposal — 0009_02_archive-and-deploy-command

## Why

The common end-of-epic ritual is "archive everything that's done, then ship the branch" — today two
separate commands (`/ptp:archive <selector>` then `/ptp:deploy`) with an easy-to-forget ordering
constraint: archive **must** run before deploy, because the deploy squash-merges the feature branch
that still contains the just-archived spec moves. Running them by hand also has no guard against a
**partial** outcome — a half-archived set followed by a deploy could ship a branch whose spec state is
inconsistent. A single `/ptp:archive-and-deploy` command that chains the two phases with a hard
archive-convergence gate removes the ordering footgun and guarantees deploy runs only when every
resolved change archived successfully.

## What Changes

- Add a new `/ptp:archive-and-deploy` command (`commands/archive-and-deploy.md`) — a **thin command**
  that defers to a new `ptp-archive-and-deploy` orchestration skill, mirroring `/ptp:full`'s
  thin-command-defers-to-skill shape.
- Add the `ptp-archive-and-deploy` orchestration skill (`skills/ptp-archive-and-deploy/SKILL.md`) that
  chains two phases with an **archive-convergence gate** between them: **Phase A** archives each
  resolved change in story order through the **existing, unweakened** `/ptp:archive` gates (reusing the
  `ptp-run-at-model` methodology at `sonnet.medium` per change); then **Phase B** runs a **single**
  `/ptp:deploy` (reusing `ptp-deploy` on the current branch at `sonnet.medium`). Deploy runs **only if
  every** resolved change archived successfully; any archive gate-refusal STOPs the whole command
  **before** deploy and reports which change blocked (no partial deploy).
- The command resolves its selector via `ptp-change-selector` (consuming `epic:all`, `epic:XXXX`, a
  bare id, or `story:NN`) and adopts the **branch-guard deploy exemption** posture: operates on the
  current feature branch, refuses on `master`/`main`, does **not** cut a branch.
- The empty selector defers to **archive's existing empty default / disambiguation** — it does **not**
  silently archive everything.
- The command **never self-approves a PR** — it defers to `ptp-deploy`'s posture (a required approval
  surfaces as `needs-human-action` with the `/ptp:deploy-pr-approved` follow-up).
- Edit `skills/ptp-change-selector/SKILL.md` §5 to register `archive-and-deploy` as a **set-capable
  consumer** (Role B).

## Context

Part of splitting 'add /ptp:archive-and-deploy command with epic:all/XXXX/change-id/story-id selector' into slices 0009_01_epic-all-selector, 0009_02_archive-and-deploy-command, 0009_03_readme-and-registration. This slice depends on 0009_01_epic-all-selector.

`0009_01_epic-all-selector` adds the `epic:all` selector form to the shared `ptp-change-selector`
grammar; this command consumes it. The established house pattern for a "thin command → orchestration
skill chaining two phases with a convergence gate between them" is `/ptp:full` →
`skills/ptp-full/SKILL.md` (plan phase → plan-convergence gate → run phase). This slice mirrors that
shape exactly: archive phase → archive-convergence gate → deploy phase. The two phases reuse existing
flows as-is: `/ptp:archive` (`commands/archive.md`, with its gates and `ptp-run-at-model` spawn at
`sonnet.medium`) and `ptp-deploy` (`skills/ptp-deploy/SKILL.md`, driven by `/ptp:deploy` at
`sonnet.medium`, the documented `ptp-branch-guard` exemption that never cuts a branch).

## Goals

- A single `/ptp:archive-and-deploy <selector>` archives every resolved change (through the existing,
  unweakened archive gates, in story order) then deploys the current feature branch **exactly once** —
  only if **all** archives succeeded.
- The command is thin and defers to the `ptp-archive-and-deploy` orchestration skill, mirroring
  `/ptp:full`.
- The selector resolves via `ptp-change-selector` (consuming `epic:all`, `epic:XXXX`, a bare id, or
  `story:NN`); the command is registered as a set-capable consumer in §5.
- An archive-convergence gate: any archive gate-refusal STOPs the whole command **before** deploy and
  names the blocking change. No partial deploy after a failed archive.
- Branch-guard posture matches `/ptp:deploy`: operates on the current feature branch, refuses on
  `master`/`main`, does **not** cut a branch (deploy exemption).
- The command never self-approves a PR — it defers to `ptp-deploy`'s `needs-human-action` posture with
  the `/ptp:deploy-pr-approved` follow-up.

## Non-goals

- README / discoverability wiring and any registration beyond the §5 set-capable-consumer entry —
  that is slice `0009_03_readme-and-registration`.
- Adding the `epic:all` selector grammar itself — that is the dependency slice
  `0009_01_epic-all-selector`.
- Weakening, reordering, or adding archive gates, or changing `ptp-archive`'s / `ptp-deploy`'s internal
  methodology. This slice **reuses** both as-is.
- A per-change deploy, a "deploy then archive" ordering, a best-effort partial deploy, or any
  auto-approve / `--admin` bypass.
- A force / gate-bypass variant (that role belongs to `/ptp:archive-force`).

## Alternatives considered

- **Thin command → new `ptp-archive-and-deploy` orchestration skill chaining the two existing flows
  with an archive-convergence gate (CHOSEN).** Mirrors the proven `/ptp:full` shape (two phases + a
  convergence gate + glue). Maximal reuse, low blast radius (two new files + one §5 line), and
  inherits every existing gate, the never-self-approve posture, and the branch-guard exemption for
  free.
- **A flag on `/ptp:deploy` (e.g. `/ptp:deploy --archive epic:XXXX`) (REJECTED).** Overloads deploy
  with a selector and a whole second phase, blurring its "operates on the branch, no selector"
  contract and forcing the archive gates' interactive confirmations into the deploy command. A
  dedicated command with its own orchestration skill is cleaner and matches `/ptp:full`.
- **A `workflows/` JS workflow looping archive-then-deploy (REJECTED).** Over-engineered (YAGNI).
  Workflow agents are non-interactive and could not perform the archive review-clean / confirm-action
  prompts, which must stay in the outer session. A markdown orchestration skill in the outer session
  is the correct altitude.
- **Best-effort archive then deploy whatever archived (REJECTED).** Violates the explicit design
  point: any archive refusal must STOP before deploy. A partial deploy could ship an inconsistent spec
  state. The gate is all-or-nothing on archive.

## Design

A two-phase linear state machine owned by the new `ptp-archive-and-deploy` skill, fronted by a thin
`/ptp:archive-and-deploy` command. The full drill-down is in `design.md`; the essentials:

1. **Resolve the selector** via `ptp-change-selector` (`epic:all` | `epic:XXXX` | bare id | `story:NN`
   | empty→archive's default). Empty defers to archive's `openspec list` disambiguation — no silent
   archive-all.
2. **Outer abort-preconditions** (outer session, before any spawn): HEAD is not `master`/`main` (else
   STOP — nothing to deploy from the base branch; deploy exemption), and `gh` is authenticated (else
   STOP). A guaranteed abort never spawns a subagent.
3. **Phase A — archive each resolved change in story order** through the existing `/ptp:archive` flow,
   unweakened: per change, the **outer session** performs the interactive review-clean and
   confirm-action confirmations (the subagent is non-interactive), then one foreground `sonnet`
   subagent (`ptp-run-at-model` at `sonnet.medium`) runs the non-interactive archive and re-enforces
   tasks-complete + validation as hard refusals — one blocking subagent per change, never a fan-out.
4. **Archive-convergence gate.** Enter deploy **only if every** resolved change archived (`completed`).
   The first archive that returns `refused` STOPs the whole command **before** deploy and the report
   names the blocking change. No partial deploy.
5. **Phase B — deploy exactly once** on the current branch (deploy operates on the branch, not per
   change), reusing `ptp-deploy` at `sonnet.medium` via `ptp-run-at-model` (start phase `commit`, mode
   `deploy`). Because nesting is one level only, the deploy runs **inline at one nesting level**:
   wrapped in a `ptp-run-at-model` subagent, `ptp-deploy` resolves its PR-stage and deploy-stage fix
   loops **inline** (with the subagent's own tools) and never spawns a nested fix subagent, per
   `ptp-run-at-model`'s nesting caveat. Relay the terminal state verbatim in meaning: `completed` / `refused` / `needs-human-action`
   (with the `/ptp:deploy-pr-approved` follow-up). Never self-approves.

## Risks & edge cases

- **Wrong ordering (deploy before archive).** The deploy squash-merges the branch; archive must run
  first so the spec moves are in the shipped branch. The state machine fixes archive → gate → deploy.
- **Partial archive then deploy.** Mitigated by the all-or-nothing archive-convergence gate; the first
  refusal STOPs before deploy and names the blocking change.
- **Interactive confirmation in a non-interactive subagent.** Mitigated by keeping review-clean and
  confirm-action in the **outer** session before each archive spawn (per `ptp-run-at-model`).
- **Nesting overflow.** Nesting is one level only. Mitigated by running deploy at one nesting level:
  wrapped in `ptp-run-at-model`, `ptp-deploy` resolves its fix loops inline and never spawns a nested
  fix subagent, per `ptp-run-at-model`'s nesting caveat.
- **Self-approving a PR.** Forbidden by GitHub and ptp; deferred to `ptp-deploy`'s never-self-approve /
  `needs-human-action` posture — never bypassed here.
- **Empty selector silently deploying everything.** Mitigated: empty defers to archive's existing
  default / disambiguation; no silent archive-all, no auto-`epic:all`.
- **Refuses on `master`/`main`.** The outer abort-precondition STOPs before any archive when HEAD is
  `master`/`main` (nothing to deploy from the base branch).
- **Scope creep into README/registration.** Mitigated by the explicit Non-goal (slice 0009_03).

## Impact

- Affected spec capability: new `archive-and-deploy` capability (spec delta in this slice's
  `specs/archive-and-deploy/spec.md`). No existing `archive-and-deploy` spec exists, so this is a new
  capability.
- Affected source (in apply, not this slice): **ADD** `commands/archive-and-deploy.md`, **ADD**
  `skills/ptp-archive-and-deploy/SKILL.md`, **EDIT** `skills/ptp-change-selector/SKILL.md` §5 (register
  the consumer).
- Reuses (unchanged): `commands/archive.md` / the archive gates, `skills/ptp-deploy/SKILL.md` and
  `/ptp:deploy`, `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-branch-guard/SKILL.md`,
  `skills/ptp-full/SKILL.md` (shape precedent).
- Depends on `0009_01_epic-all-selector` (the `epic:all` grammar form it consumes).
- Backwards compatibility: purely additive — no existing command or skill changes behavior; only a §5
  registration line is appended.
- Telemetry / migration: none.

## Success criteria

- `/ptp:archive-and-deploy` is a thin command that defers to a `ptp-archive-and-deploy` orchestration
  skill, mirroring `/ptp:full`'s shape.
- The selector resolves via `ptp-change-selector` and consumes `epic:all`, `epic:XXXX`, a bare id, and
  `story:NN`; `archive-and-deploy` is registered as a set-capable consumer in §5 of
  `skills/ptp-change-selector/SKILL.md`.
- Each resolved change is archived through the existing archive gates (unweakened) in story order, with
  the interactive confirmations in the outer session.
- The archive-convergence gate enters deploy **only if all** archives succeeded; any refusal STOPs
  before deploy and names the blocking change (no partial deploy).
- Deploy runs **exactly once** at the end on the current feature branch, reusing `ptp-deploy`.
- The command refuses on `master`/`main` and does **not** cut a branch (deploy exemption).
- The empty selector defers to archive's existing default (no silent archive-all).
- The command never self-approves a PR — a required approval surfaces as `needs-human-action` with
  `/ptp:deploy-pr-approved`.
- `npx -y openspec validate 0009_02_archive-and-deploy-command --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0009_02_archive-and-deploy-command\brainstorm.md`
- Files being changed (in apply): `commands/archive-and-deploy.md` (new),
  `skills/ptp-archive-and-deploy/SKILL.md` (new), `skills/ptp-change-selector/SKILL.md` §5 (edit).
- Pattern references: `commands/full.md` + `skills/ptp-full/SKILL.md` (thin command + two-phase
  orchestration skill with a convergence gate); `commands/archive.md` (archive gates +
  `ptp-run-at-model`); `commands/deploy.md` + `skills/ptp-deploy/SKILL.md` (deploy posture +
  branch-guard exemption); `skills/ptp-run-at-model/SKILL.md` (spawn-and-relay + nesting caveat);
  `skills/ptp-change-selector/SKILL.md` §5 (consumer roles).
- Dependency: `0009_01_epic-all-selector` (the `epic:all` grammar form).
