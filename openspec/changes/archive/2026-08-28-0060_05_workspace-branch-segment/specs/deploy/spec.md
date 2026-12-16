# deploy — spec delta

## ADDED Requirements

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

## MODIFIED Requirements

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
