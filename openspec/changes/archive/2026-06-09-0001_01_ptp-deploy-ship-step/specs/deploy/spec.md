# Spec delta — `deploy` capability

## ADDED Requirements

### Requirement: Terminal ship pipeline from a feature branch

The system SHALL provide a `/ptp:deploy` command that takes the work on the current feature
branch and lands it in production by running, in order: commit → push → open or reuse a PR →
merge (squash by default) → delete the merged branch → run the project's deploy CI/CD action →
return to a clean base branch via the `ptp-master` skill. The `ptp-deploy` skill (driving
`/ptp:deploy` and `/ptp:deploy-pr-approved`, including its internal deploy-fix mini-flows)
SHALL be the only documented ptp path permitted to commit, push, and merge as part of
shipping.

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

`/ptp:deploy` and `/ptp:deploy-pr-approved` SHALL refuse to run when HEAD is the base branch
(`master`/`main`), because there is nothing to deploy from the base branch. This is a
documented special case in `ptp-branch-guard` — the inverse of the `/ptp:master` land-on-master
exception — and these commands SHALL NOT run the branch guard to cut a branch for their own
work.

#### Scenario: Invoked on master

- **WHEN** `/ptp:deploy` is invoked while HEAD is `master` or `main`
- **THEN** the command STOPs before any write and reports that there is nothing to deploy from
  the base branch, instructing the user to run from the feature branch

### Requirement: Approval is detected, never self-approved or admin-bypassed

The system SHALL determine the approval merge-gate by reading the PR's `reviewDecision` rather
than from any configuration key. It SHALL NEVER run `gh pr review --approve` and SHALL NEVER
`--admin`-bypass a required approval. There SHALL be no `autoApprove` config key and no
`--auto` switch.

#### Scenario: Required approval is not present

- **WHEN** the PR's `reviewDecision` is `REVIEW_REQUIRED` or `CHANGES_REQUESTED`
- **THEN** `/ptp:deploy` STOPs after opening the PR, prints the PR URL, instructs that a
  *different* collaborator must approve it, and hands off to `/ptp:deploy-pr-approved` — without
  attempting `gh pr review --approve` or an `--admin` merge

#### Scenario: No approval required or already approved

- **WHEN** the PR's `reviewDecision` is `APPROVED`, empty, or null
- **THEN** the command proceeds to `gh pr merge --<mergeMethod> --delete-branch`

### Requirement: Approved continuation command

The system SHALL provide a `/ptp:deploy-pr-approved` command that re-enters the same
`ptp-deploy` skill at the merge phase, for the case where `/ptp:deploy` stopped because branch
protection required an approval it could not provide itself. It SHALL re-verify that the PR
exists, the branch is pushed, and the required approval is now present before merging.

#### Scenario: Resuming after a collaborator approves

- **WHEN** a *different* collaborator has approved the PR and `/ptp:deploy-pr-approved` is run on
  the feature branch
- **THEN** the command verifies the approval, runs the bounded PR-stage fix loop if needed,
  squash-merges + deletes the branch, runs the deploy action, and lands on a clean base branch

#### Scenario: Required approval still missing

- **WHEN** `/ptp:deploy-pr-approved` is run but the required approval is still not present
- **THEN** the command STOPs and tells the user to get the PR approved first

### Requirement: Bounded autonomous fix loops

The system SHALL bound both autonomous fix loops — the PR-stage loop (merge conflicts and
failing required checks) and the deploy-stage loop (a failed deploy run) — independently by
`deploy.maxFixRounds` (default 3). On exhausting a loop's cap the command SHALL STOP and report;
it SHALL NEVER loop unbounded and SHALL NEVER merge over failing required checks.

#### Scenario: PR-stage fixes within budget

- **WHEN** the PR has merge conflicts or failing required checks
- **THEN** the command resolves conflicts / fixes failing checks (delegating substantial fixes to
  a subagent), commits, pushes, and re-evaluates, up to `maxFixRounds` times, exiting the loop
  once the PR is mergeable and green

#### Scenario: Fix budget exhausted

- **WHEN** a fix loop reaches `maxFixRounds` without resolving the blocker
- **THEN** the command STOPs and reports the outstanding conflicts/failures rather than merging

### Requirement: Deploy-failure fixes never touch the base branch

When a deploy run fails, the system SHALL fix it through a `ptp/deploy-fix-*` branch and the
commit→PR→merge mini-flow, then re-dispatch the deploy — it SHALL NEVER commit a deploy fix
directly to the base branch.

#### Scenario: Deploy run concludes failure

- **WHEN** the deploy run concludes `failure` within the deploy-stage fix budget
- **THEN** the command cuts `ptp/deploy-fix-<id>` from the up-to-date base branch, applies the
  fix, runs the commit→PR→merge mini-flow for that branch, and re-dispatches + re-watches the
  deploy

### Requirement: Graceful degradation when no deploy workflow exists

The system SHALL resolve the deploy workflow from `deploy.workflow` if set, otherwise
auto-detect a `deploy`/`release`/`publish` workflow under `.github/workflows`. When no deploy
workflow is found, it SHALL report "no deploy action detected" and skip the deploy step rather
than error.

#### Scenario: Repo with no deploy workflow

- **WHEN** the repo has no `.github/workflows` deploy/release/publish workflow and no
  `deploy.workflow` override
- **THEN** the command reports that no deploy action was detected, skips the deploy and
  deploy-fix phases, and proceeds to land on a clean base branch

### Requirement: Configuration with safe defaults

The system SHALL read an optional `deploy` config block from the merged ptp config (global
`~/.claude/ptp/config.json` then project `<repo>/.claude/ptp/config.json`) with keys
`mergeMethod` (default `"squash"`), `maxFixRounds` (default `3`), `workflow` (default `null`),
and `inputs` (default `{}`). Any missing file, missing key, or invalid value SHALL fall back to
its default — the command SHALL NEVER fail to start over a config typo.

#### Scenario: Missing or malformed config

- **WHEN** the `deploy` block, a key, or the config file is missing or contains an unknown value
- **THEN** the command applies the documented default for each affected key and starts normally
