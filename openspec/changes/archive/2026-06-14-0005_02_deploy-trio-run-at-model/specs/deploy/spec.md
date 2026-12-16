# deploy Specification Delta — 0005_02 deploy trio run-at-model

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Deploy trio runs at a deterministic model via run-at-model

`/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master` SHALL run their ship work via
the `ptp-run-at-model` skill at the target `sonnet.medium`, replacing the previous soft
`ptp-model-effort-check` invocation, which SHALL be removed once these are the last consumers. Before
spawning the wrapping subagent, the calling command SHALL run its cheap, guaranteed-abort
preconditions (HEAD is not `master`/`main`; `gh` is authenticated) in the outer session, so a
guaranteed abort does not spawn a doomed subagent. The deploy trio remains a documented branch-guard
exemption and SHALL NOT cut a branch via the guard, so the outer step is the abort-precondition only,
not a `ptp-branch-prep` workflow.

#### Scenario: deploy runs at sonnet.medium without the soft prompt

- **WHEN** the user runs `/ptp:deploy` on a feature branch while the session is on a different
  model/effort
- **THEN** the cheap outer preconditions run in the session, then the ship work runs in a
  `sonnet.medium` subagent via `ptp-run-at-model`, and the user is not prompted to switch the session
  model by `ptp-model-effort-check`

#### Scenario: Guaranteed abort does not spawn a subagent

- **WHEN** `/ptp:deploy` (or `/ptp:merge-to-master`) is invoked while HEAD is `master`/`main`, or
  `gh` is not authenticated
- **THEN** the command STOPs in the outer session with the appropriate guidance and no subagent is
  spawned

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
substantial fix to a fix subagent. The git operations of those loops — cutting `ptp/deploy-fix-*`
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
- **THEN** the subagent cuts `ptp/deploy-fix-<id>`, applies the fix inline, runs the commit→PR→merge
  mini-flow, and re-dispatches the deploy — without spawning a nested fix subagent and without
  committing the fix to the base branch directly
