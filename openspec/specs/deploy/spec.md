# deploy Specification

## Purpose
TBD - created by archiving change 0001_01_ptp-deploy-ship-step. Update Purpose after archive.
## Requirements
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

### Requirement: Approval is detected, never self-approved or admin-bypassed

The system SHALL determine the approval merge-gate by reading the PR's `reviewDecision` rather
than from any configuration key. It SHALL NEVER run `gh pr review --approve` and SHALL NEVER
`--admin`-bypass a required approval. There SHALL be no `autoApprove` config key and no
`--auto` switch. When the deploy work runs inside the `ptp-run-at-model` wrapping subagent (the
default for `/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master`), a
required-but-unmet approval SHALL be returned as the `needs-human-action` terminal state — with a
reason ("PR requires an approving review; the author cannot approve their own PR"), the PR URL, and
the exact follow-up command — and the outer session SHALL surface that follow-up command verbatim.
The follow-up command SHALL be `/ptp:deploy-pr-approved` in `deploy` mode and "re-run
`/ptp:merge-to-master`" in `merge-only` mode. A required-approval stop SHALL NOT be reported as a
success or as a plain refusal.

#### Scenario: Required approval is not present

- **WHEN** the PR's `reviewDecision` is `REVIEW_REQUIRED` or `CHANGES_REQUESTED`
- **THEN** `/ptp:deploy` STOPs after opening the PR, prints the PR URL, instructs that a
  *different* collaborator must approve it, and hands off to `/ptp:deploy-pr-approved` — without
  attempting `gh pr review --approve` or an `--admin` merge

#### Scenario: No approval required or already approved

- **WHEN** the PR's `reviewDecision` is `APPROVED`, empty, or null
- **THEN** the command proceeds to `gh pr merge --<mergeMethod> --delete-branch`

#### Scenario: Required-approval stop relayed as needs-human-action

- **WHEN** the deploy work runs inside the `ptp-run-at-model` subagent and the PR's `reviewDecision`
  is `REVIEW_REQUIRED` or `CHANGES_REQUESTED`
- **THEN** the subagent returns the `needs-human-action` terminal state carrying the reason, the PR
  URL, and the follow-up command (`/ptp:deploy-pr-approved` in `deploy` mode, "re-run
  `/ptp:merge-to-master`" in `merge-only` mode), and the outer session surfaces that follow-up command
  verbatim rather than reporting success

#### Scenario: deploy-pr-approved with the approval still missing

- **WHEN** `/ptp:deploy-pr-approved` runs but the required approval is still not present
- **THEN** the subagent returns `needs-human-action` instructing the user to have a *different*
  collaborator approve the PR and then re-run `/ptp:deploy-pr-approved`, rather than reporting a
  success or a plain refusal

### Requirement: Approved continuation command

The system SHALL provide a `/ptp:deploy-pr-approved` command that re-enters the same
`ptp-deploy` skill at the merge phase, for the case where `/ptp:deploy` stopped because branch
protection required an approval it could not provide itself. It SHALL re-verify that the PR
exists, the branch is pushed, and the required approval is now present before merging. When run
inside the `ptp-run-at-model` wrapping subagent (the default), a still-missing required approval
SHALL be surfaced as the `needs-human-action` terminal state (reason + PR URL + the follow-up
"have a *different* collaborator approve, then re-run `/ptp:deploy-pr-approved`"), not a plain
success or refusal.

#### Scenario: Resuming after a collaborator approves

- **WHEN** a *different* collaborator has approved the PR and `/ptp:deploy-pr-approved` is run on
  the feature branch
- **THEN** the command verifies the approval, runs the bounded PR-stage fix loop if needed,
  squash-merges + deletes the branch, runs the deploy action, and lands on a clean base branch

#### Scenario: Required approval still missing

- **WHEN** `/ptp:deploy-pr-approved` is run but the required approval is still not present
- **THEN** the wrapping subagent returns the `needs-human-action` terminal state carrying the PR URL
  and the follow-up (have a *different* collaborator approve the PR, then re-run
  `/ptp:deploy-pr-approved`), and the outer session surfaces that follow-up verbatim rather than
  reporting a success or a plain refusal

### Requirement: Bounded autonomous fix loops

The system SHALL bound both autonomous fix loops — the PR-stage loop (merge conflicts and
failing required checks) and the deploy-stage loop (a failed deploy run) — independently by
`deploy.maxFixRounds` (default 3). On exhausting a loop's cap the command SHALL STOP and report;
it SHALL NEVER loop unbounded and SHALL NEVER merge over failing required checks. When the loop
runs inside the `ptp-run-at-model` wrapping subagent (the default for the deploy trio), substantial
fixes SHALL be resolved inline and SHALL NOT be delegated to a nested fix subagent; only an
unwrapped, direct outer-session invocation of `ptp-deploy` MAY delegate a substantial fix to a fix
subagent.

#### Scenario: PR-stage fixes within budget

- **WHEN** the PR has merge conflicts or failing required checks
- **THEN** the command resolves conflicts / fixes failing checks (inline when running inside the
  run-at-model subagent — never a nested subagent — or, only in an unwrapped outer-session run,
  optionally delegating substantial fixes to a subagent), commits, pushes, and re-evaluates, up to
  `maxFixRounds` times, exiting the loop once the PR is mergeable and green

#### Scenario: Fix budget exhausted

- **WHEN** a fix loop reaches `maxFixRounds` without resolving the blocker
- **THEN** the command STOPs and reports the outstanding conflicts/failures rather than merging

### Requirement: Deploy-failure fixes never touch the base branch

When a deploy run fails, the system SHALL fix it through a branch whose leaf is `deploy-fix-<id>` —
named per the branch-name shape `ptp-workspace` owns, which `ptp-deploy` SHALL reference rather than
restate — and the commit→PR→merge mini-flow, then re-dispatch the deploy; it SHALL NEVER commit a
deploy fix directly to the base branch.

#### Scenario: Deploy run concludes failure

- **WHEN** the deploy run concludes `failure` within the deploy-stage fix budget
- **THEN** the command cuts a branch with the leaf `deploy-fix-<id>` from the up-to-date base branch,
  applies the fix, runs the commit→PR→merge mini-flow for that branch, and re-dispatches +
  re-watches the deploy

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

The system SHALL read an optional `deploy` config block from the ptp configuration merged by
the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its
precedence, with keys
`mergeMethod` (default `"squash"`), `maxFixRounds` (default `3`), `workflow` (default `null`),
and `inputs` (default `{}`). A layer whose file is missing, whose key is absent, or whose value is
invalid SHALL leave the previously resolved value for that key unchanged, each key's default applying
only when no layer supplies a valid value — the command SHALL NEVER fail to start over a config typo.

#### Scenario: Missing or malformed config

- **WHEN** the `deploy` block, a key, or a config layer is missing or contains an unknown value
- **THEN** the command keeps whatever an earlier layer validly resolved for each affected key,
  applies the documented default only where no layer supplied a valid value, and starts normally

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

### Requirement: Fix loops run inline inside the run-at-model subagent

When the `ptp-deploy` skill runs inside a `ptp-run-at-model` subagent, both fix loops SHALL resolve inline and SHALL NOT spawn a nested fix subagent.
Concretely, the PR-stage fix loop and the deploy-stage fix loop SHALL resolve conflicts, failing
checks, and deploy failures **inline** using the subagent's own tools (one-level nesting forbids a
nested spawn).
Only an unwrapped, direct outer-session invocation of `ptp-deploy` MAY optionally delegate a
substantial fix to a fix subagent. The git operations of those loops — cutting `deploy-fix-<id>`
branches, merging the base branch, committing, and pushing through the PR mini-flow — SHALL be
unaffected, and the invariant that a deploy fix is never committed to the base branch directly SHALL
be preserved.

#### Scenario: Hard conflict resolved inline inside the subagent

- **WHEN** the PR-stage fix loop encounters a substantial merge conflict while `ptp-deploy` is running
  inside a `ptp-run-at-model` subagent
- **THEN** the subagent resolves the conflict inline (Bash/Edit), commits, and pushes, without spawning
  a nested fix subagent

#### Scenario: Deploy-stage fix uses a deploy-fix branch without a nested subagent

- **WHEN** a deploy run concludes `failure` while `ptp-deploy` is running inside a `ptp-run-at-model`
  subagent
- **THEN** the subagent cuts a branch with the leaf `deploy-fix-<id>`, applies the fix inline, runs the commit→PR→merge
  mini-flow, and re-dispatches the deploy — without spawning a nested fix subagent and without
  committing the fix to the base branch directly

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

### Requirement: Deploy reads the change id from the branch's final segment

`ptp-deploy` SHALL derive the openspec change id(s) it names in the commit message and PR body from
the **final path segment** of the current branch name. The branch-name shape is owned by
`ptp-workspace`, which puts the leaf last in both of its forms, so the one rule SHALL read a
two-segment name — the root workspace's current shape, and the shape of every branch cut before that
shape existed — and a three-segment nested-workspace name identically, without distinguishing them.
When that segment is not a change id or an `epic-XXXX` selector, the system SHALL fall back to the
changed paths under the resolved workspace's `openspec/changes/`, exactly as today. The system SHALL
NOT require a branch to be renamed before it can be shipped.

#### Scenario: Nested-workspace branch

- **WHEN** `/ptp:deploy` runs on `ptp/storefront/0275_01_checkout-retry`
- **THEN** it infers change id `0275_01_checkout-retry` from the final segment and uses that
  change's `proposal.md` title for the PR body

#### Scenario: Two-segment branch still ships

- **WHEN** `/ptp:deploy` runs on `ptp/0275_01_checkout-retry` — cut either by the root workspace or
  before the workspace shape existed
- **THEN** it infers the same change id from the final segment and ships without requiring a rename

#### Scenario: Summary leaf falls back to changed paths

- **WHEN** `/ptp:deploy` runs on `ptp/storefront/checkout-retry-fixes`, whose leaf is a kebab summary
- **THEN** it falls back to the change folders changed under the resolved workspace's
  `openspec/changes/`

