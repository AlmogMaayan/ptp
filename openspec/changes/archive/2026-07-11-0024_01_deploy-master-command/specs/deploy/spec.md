# deploy — spec delta for `0024_01_deploy-master-command`

## ADDED Requirements

### Requirement: Deploy the current master without landing a feature branch

The system SHALL provide a `/ptp:deploy-master` command, driven by a new `ptp-deploy-master` skill,
that triggers the project's deploy CI/CD action against the **current `master`/`main`** by reusing
the exact CI/CD-trigger action of `ptp-deploy` Phase `deploy` (step 7): resolve `deploy.workflow`
(ptp config) or auto-detect a `.github/workflows/*.yml` matching `deploy`/`release`/`publish`
(preferring `deploy.yml`), then — when the workflow declares `workflow_dispatch` — `gh workflow run
<workflow> [-f key=value …]` using `deploy.inputs`, then `gh run watch <run-id>` to completion. The
command SHALL NOT commit, push, open or reuse a PR, run the PR-stage fix loop, evaluate an approval
gate, merge, delete a branch, run the deploy-stage `deploy-fix` loop, or invoke the `ptp-master`
land phase. It SHALL run its skill via `ptp-run-at-model` at `sonnet.medium`. The behavior of
`/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master` SHALL be unchanged.

#### Scenario: Dispatch the deploy workflow on a clean master

- **WHEN** `/ptp:deploy-master` is run while HEAD is `master`/`main`, the working tree is clean,
  `gh` is authenticated, and a `workflow_dispatch`-able deploy workflow is detectable (or set via
  `deploy.workflow`)
- **THEN** the command dispatches that workflow with `gh workflow run` (passing any `deploy.inputs`),
  watches the run to completion with `gh run watch`, and reports the run id and conclusion — without
  committing, pushing, opening a PR, merging, or deleting any branch

#### Scenario: Refuses when not on the base branch

- **WHEN** `/ptp:deploy-master` is invoked while HEAD is a feature branch (not `master`/`main`)
- **THEN** the command STOPs before any action and reports that it deploys the current `master`,
  instructing the user to switch to `master` first (e.g. via `/ptp:master`)

#### Scenario: Refuses on a dirty working tree

- **WHEN** `/ptp:deploy-master` is invoked on `master` but `git status --porcelain
  --untracked-files=all` is non-empty
- **THEN** the command STOPs before any action and reports that it deploys `master` as-is and
  commits nothing, instructing the user to commit/stash or to use `/ptp:deploy` to ship changes

#### Scenario: gh CLI missing or unauthenticated

- **WHEN** `/ptp:deploy-master` is invoked and `gh` is not installed or not authenticated
- **THEN** the command STOPs before any action with install / `gh auth login` guidance

#### Scenario: No deploy workflow detected

- **WHEN** `/ptp:deploy-master` runs on a clean `master` with `gh` authenticated but no deploy
  workflow is detectable and none is configured via `deploy.workflow`
- **THEN** the command reports "no deploy action detected" and STOPs without error (graceful
  degradation), triggering nothing

#### Scenario: Resolved deploy workflow is not dispatchable

- **WHEN** the resolved deploy workflow does not declare `workflow_dispatch`
- **THEN** the command STOPs and reports that it cannot trigger a non-dispatchable workflow against
  `master` (there is no push or merge for the run to piggyback on), rather than silently doing
  nothing

#### Scenario: Deploy run concludes in failure

- **WHEN** the dispatched deploy run concludes `failure`
- **THEN** the command reports the failing run id and logs and STOPs — it does **not** run any
  deploy-fix loop, cut a fix branch, or open a PR (those are excluded by design)

### Requirement: deploy-master is a land-on-master branch-guard exception

`/ptp:deploy-master` SHALL NOT run the `ptp-branch-guard` preamble. Like `/ptp:master`, it operates
on `master`/`main`, authors no ptp/OpenSpec working-tree artifact, cuts no branch, and commits
nothing; running the guard would cut a `ptp/<…>` branch and defeat the command. The `ptp-branch-guard`
skill's "Which steps run the guard" section SHALL document `/ptp:deploy-master` under the
land-on-master exception category alongside `/ptp:master`.

#### Scenario: Invoked on master does not cut a branch

- **WHEN** `/ptp:deploy-master` is invoked while HEAD is `master`
- **THEN** the command proceeds with its preconditions and deploy trigger without running the branch
  guard and without cutting or switching to any `ptp/<…>` branch
