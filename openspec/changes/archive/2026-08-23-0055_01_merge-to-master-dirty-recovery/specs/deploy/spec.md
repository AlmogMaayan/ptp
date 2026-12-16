# deploy Specification (delta)

## MODIFIED Requirements

### Requirement: Refuses to run on the base branch

`/ptp:deploy` and `/ptp:deploy-pr-approved` SHALL refuse **unconditionally** to run when HEAD is the
base branch (`master`/`main`), because there is nothing to ship from the base branch and both end in a
deploy of production. This is a documented special case in `ptp-branch-guard` — the inverse of the
`/ptp:master` land-on-master exception — and neither command SHALL run the branch guard to cut a branch
for its own work.

`/ptp:merge-to-master` SHALL refuse on the base branch **only when the working tree is clean**. The
outer session SHALL classify the tree with `git status --porcelain --untracked-files=all`, whose match
set is exactly what the pipeline's `git add -A` would stage; ignored paths SHALL NOT be counted, so a
tree whose only changes are ignored files SHALL classify as clean. Empty output SHALL produce the same
STOP as today ("nothing to merge from the base branch"), before any write and without spawning a
subagent.

When that output is **non-empty**, `/ptp:merge-to-master` SHALL NOT refuse. Instead the **outer
session** — never the spawned subagent, which cannot launch a Workflow under one-level Agent nesting —
SHALL, in order: derive a feature-branch name per the `ptp-branch-guard` "Branch naming" rule for a
no-argument command deriving from the dirty tree; run the `ptp-workflow-cache-heal` step; launch
`Workflow({ name: 'ptp:ptp-branch-prep', args: { branch, base, description } })` and wait for its
return; and evaluate the continuation gate below. Only on a passing gate SHALL it continue into the
unchanged merge-only pipeline. The cheap, abort-guaranteeing `gh`-authentication check SHALL be
evaluated **before** the tree classification, so a doomed run never cuts a branch.

The continuation gate SHALL admit the pipeline **if and only if** the prep's return value is non-null,
carries no `error` key, has `onBranch === true`, and is not (`stashed === true` **and**
`stashRestored !== true`). Any other outcome SHALL be a hard STOP that writes nothing, spawns nothing,
and surfaces the prep's `branch`, `onBranch`, `stashed`, `stashRestored`, and `notes`/`error`. The gate
SHALL NEVER be downgraded to a warning that falls through, because the pipeline's next action is
`git add -A` followed by `git commit`: a leaked `onBranch: false` would commit onto the base branch, and
a leaked stash-pop conflict would stage, commit, push, and propose `<<<<<<<`/`=======`/`>>>>>>>` conflict
markers for merge.

`ptp-branch-prep` SHALL be reused exactly as it is — it already stashes with `-u` and pops the stash back
onto the newly cut branch — and this requirement SHALL NOT introduce any new branch-prep flag,
capability, or script change.

#### Scenario: Invoked on master

- **WHEN** `/ptp:deploy` is invoked while HEAD is `master` or `main`
- **THEN** the command STOPs before any write and reports that there is nothing to deploy from
  the base branch, instructing the user to run from the feature branch

#### Scenario: merge-to-master invoked on a clean master

- **WHEN** `/ptp:merge-to-master` is invoked while HEAD is `master` or `main` and
  `git status --porcelain --untracked-files=all` produces no output
- **THEN** the command STOPs before any write and reports that there is nothing to merge from
  the base branch, instructing the user to run from the feature branch — and no `ptp-branch-prep`
  workflow and no subagent are launched

#### Scenario: merge-to-master recovers a dirty master

- **WHEN** `/ptp:merge-to-master` is invoked while HEAD is `master` or `main`, `gh` is authenticated, and
  `git status --porcelain --untracked-files=all` reports staged, unstaged, or untracked changes
- **THEN** the outer session derives a feature-branch name from the pending work, runs the
  `ptp-workflow-cache-heal` step, launches `ptp:ptp-branch-prep` with `{ branch, base, description }` and
  waits for it, and — with the prep returning `onBranch: true`, no `error`, and `stashRestored: true` —
  continues into the unchanged merge-only pipeline (commit → push → PR → bounded PR-stage fix loop →
  approval gate → squash merge → delete branch → `ptp-master` land) from the new branch

#### Scenario: merge-to-master STOPs when the branch prep fails

- **WHEN** the `ptp-branch-prep` workflow returns `onBranch: false`, or a value carrying an `error` key,
  or `null`
- **THEN** `/ptp:merge-to-master` STOPs immediately, spawns no subagent, commits nothing, and surfaces
  the prep's returned fields — it SHALL NOT fall through to the pipeline's `git add -A` while HEAD may
  still be the base branch

#### Scenario: merge-to-master STOPs on a stash-pop conflict

- **WHEN** the `ptp-branch-prep` workflow returns `stashed: true` with `stashRestored` not equal to
  `true` (a conflicting `git stash pop`, with the stash deliberately left in place)
- **THEN** `/ptp:merge-to-master` STOPs before any `git add -A`, reports that the stash must be resolved
  manually and that the stash entry is still present, and spawns no subagent — so conflict markers are
  never committed, pushed, or proposed for merge

#### Scenario: gh is unauthenticated on a dirty base branch

- **WHEN** `/ptp:merge-to-master` is invoked on a dirty `master` or `main` but `gh` is not authenticated
- **THEN** the command STOPs with install / `gh auth login` guidance before classifying the tree and
  before launching `ptp-branch-prep`, leaving no branch behind

### Requirement: Merge-to-master ship variant without the deploy action

The system SHALL provide a `/ptp:merge-to-master` command that runs the same ship pipeline as
`/ptp:deploy` — commit → push → open or reuse a PR → bounded PR-stage fix loop → approval gate →
merge (squash by default) → delete the merged branch → return to a clean base branch via the
`ptp-master` skill — **except** that it SHALL NOT run the deploy CI/CD action or the deploy-stage
fix loop. It SHALL be driven by the same `ptp-deploy` skill as `/ptp:deploy`, selected by a
documented `merge-only` mode that gates off the `deploy` and `deploy-fix` phases; in `merge-only`
mode a successful merge SHALL proceed directly to the land phase. Selecting `merge-only` mode
SHALL NOT change the behavior of `/ptp:deploy` or `/ptp:deploy-pr-approved`, which run in the
default `deploy` mode.

The dirty-base-branch recovery SHALL be an **outer-session step that runs before this pipeline**, not a
modification of it: every phase from `commit` onward SHALL be unchanged, and the pipeline SHALL always
begin on a feature branch. Because the recovery requires launching the `ptp-branch-prep` Workflow, which
a subagent cannot do, the `ptp-deploy` skill SHALL NOT attempt the recovery itself. In `mode ==
merge-only` the skill's base-branch precondition SHALL remain a STOP and SHALL report that the outer
session's recovery did not run or did not pass its gate, rather than instructing the user to re-run from
a feature branch. In `mode == deploy` that precondition and its message SHALL be unchanged, which keeps
`/ptp:archive-and-deploy` — driving this skill in `deploy` mode — unaffected. The scoping SHALL be by
**mode**, never by a command-name list.

#### Scenario: Full merge-only pipeline on an unprotected repo

- **WHEN** `/ptp:merge-to-master` is run on a feature branch in a repo whose branch protection
  does not require an approving review, with `gh` authenticated
- **THEN** the work is committed with a Conventional-Commit message derived from the branch's
  openspec change(s), pushed, opened as a PR, squash-merged to the base branch, the remote branch
  deleted, and the session returned to a clean, up-to-date base branch — **without** running any
  deploy CI/CD action

#### Scenario: Deploy action is skipped by design

- **WHEN** `/ptp:merge-to-master` is run in a repo that *does* have a detectable deploy workflow
- **THEN** the command merges and lands on a clean base branch but does **not** dispatch, watch,
  or fix any deploy run — the skip is by design, not graceful degradation

#### Scenario: switch to master and pull latest after merge

- **WHEN** the merge step of `/ptp:merge-to-master` succeeds
- **THEN** the command invokes the `ptp-master` skill to switch to the base branch and
  fast-forward-pull (`git pull --ff-only`), ending on a clean, up-to-date local `master`

#### Scenario: Required approval is not present

- **WHEN** the PR's `reviewDecision` is `REVIEW_REQUIRED` or `CHANGES_REQUESTED` during
  `/ptp:merge-to-master`
- **THEN** the command STOPs after opening the PR, prints the PR URL, and instructs that a
  *different* collaborator must approve it and that the user should re-run `/ptp:merge-to-master`
  afterward — without attempting `gh pr review --approve` or an `--admin` merge

#### Scenario: Re-run after a collaborator approves

- **WHEN** a *different* collaborator has approved the PR and `/ptp:merge-to-master` is re-run on
  the feature branch
- **THEN** the command skips the commit if the tree is clean, reuses the existing PR, finds the
  approval satisfied, squash-merges + deletes the branch, and lands on a clean base branch — with
  no deploy action

#### Scenario: PR-stage fix budget exhausted

- **WHEN** the PR has merge conflicts or failing required checks that are not resolved within
  `deploy.maxFixRounds` rounds during `/ptp:merge-to-master`
- **THEN** the command STOPs and reports the outstanding conflicts/failures rather than merging
  over red checks

#### Scenario: Pipeline is unchanged after a recovery

- **WHEN** `/ptp:merge-to-master` has recovered a dirty base branch onto a fresh feature branch and the
  continuation gate passed
- **THEN** the merge-only pipeline runs exactly as it does for a run started on a feature branch — same
  phases, same mode gate skipping `deploy` and `deploy-fix`, same `ptp-master` land — and the terminal
  report additionally discloses the derived branch name and that the work was recovered from the base
  branch

#### Scenario: deploy-mode precondition is unaffected

- **WHEN** the `ptp-deploy` skill runs in `mode == deploy` (for `/ptp:deploy`,
  `/ptp:deploy-pr-approved`, or `/ptp:archive-and-deploy`) while HEAD is the base branch
- **THEN** it STOPs with its existing message unchanged, performing no tree classification and no
  recovery

### Requirement: Deploy trio runs at a deterministic model via run-at-model

`/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master` SHALL run their ship work via
the `ptp-run-at-model` skill at the target `sonnet.medium`, replacing the previous soft
`ptp-model-effort-check` invocation, which SHALL be removed once these are the last consumers. Before
spawning the wrapping subagent, the calling command SHALL run its cheap preconditions in the outer
session, so a guaranteed abort does not spawn a doomed subagent.

For `/ptp:deploy` and `/ptp:deploy-pr-approved` those preconditions are HEAD-is-not-`master`/`main` and
`gh`-is-authenticated, both guaranteed aborts; these two commands remain unconditional branch-guard
exemptions and their outer step SHALL be the abort-precondition only, never a `ptp-branch-prep` workflow.

For `/ptp:merge-to-master` the outer step SHALL additionally be permitted to run the `ptp-branch-prep`
workflow: `gh`-is-authenticated remains a guaranteed abort, and a clean base branch remains a guaranteed
abort, but a **dirty** base branch SHALL instead trigger the recovery — derive a branch name, run the
`ptp-workflow-cache-heal` step, launch `ptp:ptp-branch-prep` in the outer session, wait, and gate on the
result — before the `sonnet.medium` spawn. The recovery SHALL run in the outer session precisely because
neither a subagent nor a shelled-out Codex can launch that workflow. The run/skip decision SHALL continue
to defer to `ptp-branch-guard`, which owns the now-conditional exemption; no change to the `run-at-model`
capability is required, because its deferral clause is already generic over the guard's own decision.

#### Scenario: deploy runs at sonnet.medium without the soft prompt

- **WHEN** the user runs `/ptp:deploy` on a feature branch while the session is on a different
  model/effort
- **THEN** the cheap outer preconditions run in the session, then the ship work runs in a
  `sonnet.medium` subagent via `ptp-run-at-model`, and the user is not prompted to switch the session
  model by `ptp-model-effort-check`

#### Scenario: Guaranteed abort does not spawn a subagent

- **WHEN** `/ptp:deploy` is invoked while HEAD is `master`/`main`, or `gh` is not authenticated for any
  of the trio, or `/ptp:merge-to-master` is invoked on a base branch whose working tree is clean
- **THEN** the command STOPs in the outer session with the appropriate guidance and no subagent is
  spawned

#### Scenario: merge-to-master's outer step may run the prep workflow

- **WHEN** `/ptp:merge-to-master` is invoked on a base branch whose working tree is dirty
- **THEN** the outer step is no longer the abort-precondition only: it runs the `ptp-workflow-cache-heal`
  step and the `ptp:ptp-branch-prep` workflow, waits for the return, and spawns the `sonnet.medium`
  subagent only if the continuation gate passes — the subagent's own branch-guard check then being a
  no-op that launches nothing

#### Scenario: model-effort-check is no longer referenced

- **WHEN** this change is applied
- **THEN** `skills/ptp-model-effort-check/SKILL.md` no longer exists and no command references
  `ptp-model-effort-check`
