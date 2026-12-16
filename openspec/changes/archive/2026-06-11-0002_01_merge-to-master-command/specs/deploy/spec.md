# deploy — spec delta for `0002_01_merge-to-master-command`

## MODIFIED Requirements

### Requirement: Terminal ship pipeline from a feature branch

The system SHALL provide a `/ptp:deploy` command that takes the work on the current feature
branch and lands it in production by running, in order: commit → push → open or reuse a PR →
merge (squash by default) → delete the merged branch → run the project's deploy CI/CD action →
return to a clean base branch via the `ptp-master` skill. The `ptp-deploy` skill (driving
`/ptp:deploy`, `/ptp:deploy-pr-approved`, and the merge-only `/ptp:merge-to-master`, including
its internal deploy-fix mini-flows) SHALL be the only documented ptp path permitted to commit,
push, and merge as part of shipping.

#### Scenario: Full pipeline on an unprotected repo

- **WHEN** `/ptp:deploy` is run on a feature branch in a repo whose branch protection does not
  require an approving review, with `gh` authenticated
- **THEN** the work is committed with a Conventional-Commit message derived from the branch's
  openspec change(s), pushed, opened as a PR, squash-merged to the base branch, the remote
  branch deleted, the detected deploy workflow run to completion, and the session returned to a
  clean base branch

#### Scenario: Clean working tree

- **WHEN** `/ptp:deploy` runs and the working tree has nothing to commit
- **THEN** the commit step is skipped and the branch is still ensured pushed before the PR step

### Requirement: Refuses to run on the base branch

`/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master` SHALL refuse to run when
HEAD is the base branch (`master`/`main`), because there is nothing to ship from the base
branch. This is a documented special case in `ptp-branch-guard` — the inverse of the
`/ptp:master` land-on-master exception — and these commands SHALL NOT run the branch guard to
cut a branch for their own work.

#### Scenario: Invoked on master

- **WHEN** `/ptp:deploy` is invoked while HEAD is `master` or `main`
- **THEN** the command STOPs before any write and reports that there is nothing to deploy from
  the base branch, instructing the user to run from the feature branch

#### Scenario: merge-to-master invoked on master

- **WHEN** `/ptp:merge-to-master` is invoked while HEAD is `master` or `main`
- **THEN** the command STOPs before any write and reports that there is nothing to merge from
  the base branch, instructing the user to run from the feature branch

## ADDED Requirements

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
