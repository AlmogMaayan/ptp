# Proposal — `0024_01_deploy-master-command`

## Why

There is no ptp command that simply triggers the project's deploy CI/CD action against the current
`master` — every shipping command (`/ptp:deploy`, `/ptp:merge-to-master`, `/ptp:deploy-pr-approved`)
first commits, pushes, and opens a PR from a feature branch. When `master` is already in the desired
state, the operator needs a "deploy master as-is" trigger, not the full landing pipeline.

## What Changes

- Add a new command **`/ptp:deploy-master`** that deploys the current `master` by reusing only the
  CI/CD-trigger action `/ptp:deploy` already owns — no commit, push, PR, merge, or branch cleanup.
- Add a new skill **`ptp-deploy-master`** holding that command's methodology (preconditions,
  on-master gate, clean-tree gate, deploy-workflow resolve/dispatch/watch, terminal report). It
  references `ptp-deploy`'s Phase `deploy` / step 7 as the single source of truth for the trigger.
- Update the **`ptp-branch-guard`** skill to list `/ptp:deploy-master` under the `/ptp:master`
  land-on-master exception category (operates on `master`, authors no artifact, cuts no branch).
- Update the **README** (Shipping section + cheat sheet) to document `/ptp:deploy-master`.
- Add a **`deploy`-capability spec delta** describing the new command's behavior.
- Bump the plugin **version** (`0.1.34` → `0.1.35`) in **both** manifests that carry it —
  `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (kept in sync per the repo's
  release convention) — for the new user-visible command.

## Context

The shipping methodology lives in `skills/ptp-deploy/SKILL.md`, a two-dial skill (start phase ∈
{commit, merge}, mode ∈ {deploy, merge-only}) that drives `commands/deploy.md`,
`commands/deploy-pr-approved.md`, and `commands/merge-to-master.md`. Its Phase `deploy` / **step 7**
is the exact CI/CD-trigger action to reuse: resolve `deploy.workflow` (ptp config) or auto-detect a
`.github/workflows/*.yml` matching `deploy`/`release`/`publish` (prefer `deploy.yml`), then
`gh workflow run <wf> [-f k=v …]` with `deploy.inputs`, then `gh run watch <run-id>` to completion.

Every one of those commands, however, refuses on `master` and requires a feature branch, because
they always commit/push/merge. The inverse convenience utility `commands/master.md` (skill
`skills/ptp-master/…`) *operates on `master`*, gates on a clean tree, and authors nothing —
`/ptp:deploy-master` belongs to that family behaviorally (on-master, no commit) while borrowing the
deploy trigger from `ptp-deploy`. The branch-guard classification is documented in
`skills/ptp-branch-guard/SKILL.md` ("Which steps run the guard"), which must be extended.

## Goals

- An operator on a clean `master` can run `/ptp:deploy-master` to dispatch the detected deploy
  workflow (honoring `deploy.workflow` / `deploy.inputs`), watch it to completion, and see its
  conclusion — with zero git history changes.
- The command refuses, before any action, when: HEAD is not `master`/`main`; the working tree is
  dirty; `gh` is missing/unauthenticated; no deploy workflow is detectable; or the resolved
  workflow is not `workflow_dispatch`-able.
- The existing `/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master` behavior is
  byte-for-byte unchanged.

## Non-goals

- Does **not** commit, push, open/reuse a PR, run the PR-stage fix loop, evaluate an approval gate,
  merge, or delete a branch.
- Does **not** run the deploy-stage `deploy-fix` loop — a failed deploy run is reported, not
  auto-fixed (that loop requires the excluded PR/merge mini-flow).
- Does **not** switch branches or pull — no `ptp-master` `land` phase (it is already on `master`).
- Does **not** modify the shared `ptp-deploy` skill or add a mode to it.
- Does **not** deploy from a feature branch — that remains `/ptp:deploy`.

## Alternatives considered

- **New command + new dedicated `ptp-deploy-master` skill that references `ptp-deploy` step 7 as
  the trigger source of truth (CHOSEN).** Matches the literal request and the reuse guidance; the
  trigger logic is referenced, not copied, so it cannot drift. Risk low, effort low/medium,
  reversibility high (pure additive markdown), blast radius small (one shared-doc edit).
- **No new skill; add a `deploy-only` mode to the shared `ptp-deploy` skill (REJECTED).** Maximizes
  reuse but contradicts the explicit "new skill" request and complicates a regression-sensitive
  shared skill that already drives three commands, while also inverting its branch precondition
  (on-master vs on-feature-branch). Higher regression risk for no user-visible benefit.
- **New command + thin skill that fully duplicates the deploy-phase steps inline (REJECTED).**
  Readable in isolation but guarantees drift the next time `ptp-deploy` step 7 changes.

(See `openspec/changes/0024_01_deploy-master-command/brainstorm.md` for the full options analysis.)

## Design

**Command `commands/deploy-master.md`** (thin, mirrors `commands/master.md` + `commands/deploy.md`
structure):
1. Outer session runs the cheap guaranteed-abort preconditions before spawning anything: HEAD is
   `master`/`main` (`git rev-parse --abbrev-ref HEAD`) — else STOP; `gh` authenticated
   (`gh auth status`) — else STOP with guidance. It is a documented branch-guard exemption — it
   never cuts a branch — so no `ptp-branch-prep` workflow runs.
2. Run the `ptp-deploy-master` work via `ptp-run-at-model` at `sonnet.medium` (one foreground
   subagent), which holds the full methodology.
3. Relay the subagent's terminal state verbatim (`completed` → deploy summary; `refused` →
   precondition/gate reason), then STOP — never report a refusal as success.

**Skill `skills/ptp-deploy-master/SKILL.md`** (methodology):
- **Config:** read + merge the same optional `deploy` block (`~/.claude/ptp/config.json` then
  project). Only `deploy.workflow` and `deploy.inputs` are used; `mergeMethod` / `maxFixRounds`
  are irrelevant (no merge, no fix loop). Config typos fall back to defaults, never crash.
- **Preconditions (read-only, abort before any action):** (1) `gh` present + authenticated; (2)
  inside a git repo; (3) **HEAD is `master`/`main`** — else STOP, guide to `/ptp:master`; (4)
  **clean working tree** (`git status --porcelain --untracked-files=all` empty) — else STOP, guide
  to `/ptp:deploy` (to ship changes) or commit/stash.
- **The single action — reuse `ptp-deploy` Phase `deploy` / step 7:** resolve `deploy.workflow` or
  auto-detect `.github/workflows/*.yml` matching `deploy`/`release`/`publish` (prefer `deploy.yml`);
  if it declares `workflow_dispatch`, `gh workflow run <wf> [-f k=v …]` with `deploy.inputs`, then
  `gh run watch <run-id>` to completion and capture the conclusion.
- **Graceful/edge outcomes:** no workflow detected → report "no deploy action detected" and STOP;
  resolved workflow not `workflow_dispatch`-able → STOP reporting it cannot trigger a
  non-dispatchable workflow on `master` (no push to piggyback on); deploy run concludes `failure` →
  report the failing run + logs (no `deploy-fix` loop).
- **No `land` phase** — already on clean `master`.
- **Terminal report:** the resolved workflow, the run id + conclusion (or the skip/refuse reason),
  and that nothing was committed/pushed/merged.

**Branch safety:** `/ptp:deploy-master` does **not** run `ptp-branch-guard`. Like `/ptp:master`, it
operates on `master`, authors no artifact, and cuts no branch — running the guard would cut a
`ptp/<…>` branch and defeat its purpose. Documented in `ptp-branch-guard`'s land-on-master
exception category.

## Risks & edge cases

- **Not on master** → STOP with guidance (`/ptp:master`); no state change.
- **Dirty working tree** → STOP with guidance; the command never commits, so a dirty tree is an
  operator error to surface, not to swallow.
- **`gh` missing/unauthenticated** → STOP with install/`gh auth login` guidance before any action.
- **No deploy workflow** → graceful "no deploy action detected" report, not an error.
- **Non-dispatchable workflow** → explicit STOP (there is no push/merge to trigger a
  non-`workflow_dispatch` workflow, unlike `/ptp:deploy`), never a silent no-op.
- **Deploy run fails** → reported with the run id + logs; not auto-fixed (no PR/merge mini-flow
  available here).
- **Drift from `ptp-deploy` step 7** → mitigated by referencing that step as the single source of
  truth rather than copying it.

## Impact

- **Affected spec capability:** `deploy` (`openspec/specs/deploy/…`) — adds a requirement for the
  `/ptp:deploy-master` command via `specs/deploy/spec.md` in this change.
- **Backwards compatibility:** N/A — pre-1.0 plugin; purely additive (one new command, one new
  skill). No existing command's behavior changes.
- **Docs:** README Shipping section + cheat sheet updated; `ptp-branch-guard` exemption list
  updated; plugin version bumped `0.1.34` → `0.1.35` in both `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json`.
- **Telemetry/migration:** none.

## Success criteria

- On a clean `master` with a dispatchable deploy workflow, `/ptp:deploy-master` dispatches it (via
  `gh workflow run`, honoring `deploy.workflow`/`deploy.inputs`), watches it, and reports the
  conclusion — with no commit/push/PR/merge (verifiable via `git log`/`git status` unchanged).
- `/ptp:deploy-master` refuses (STOPs before any action) on: not-on-master, dirty tree, missing
  `gh`, no deploy workflow, and non-dispatchable workflow — each with a distinct, actionable message.
- `git diff` of `skills/ptp-deploy/SKILL.md`, `commands/deploy.md`, `commands/deploy-pr-approved.md`,
  and `commands/merge-to-master.md` shows **no changes** (existing shipping behavior untouched).
- `npx -y openspec validate 0024_01_deploy-master-command --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0024_01_deploy-master-command\brainstorm.md`
- Reference implementation: `E:\git\AlmogMaayan\ptp\skills\ptp-deploy\SKILL.md` (Phase `deploy` /
  step 7), `E:\git\AlmogMaayan\ptp\commands\deploy.md`, `E:\git\AlmogMaayan\ptp\commands\master.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-branch-guard\SKILL.md`.
