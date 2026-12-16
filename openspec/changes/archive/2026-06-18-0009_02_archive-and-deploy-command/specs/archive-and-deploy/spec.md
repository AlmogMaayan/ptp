# archive-and-deploy — spec delta for `0009_02_archive-and-deploy-command`

## ADDED Requirements

### Requirement: `/ptp:archive-and-deploy` resolves its selector via the shared grammar

The `/ptp:archive-and-deploy` command SHALL resolve its change argument through the shared
`ptp-change-selector` grammar as a set-capable consumer, accepting the `epic:all`, `epic:XXXX`, bare
id, and `story:NN` selector forms, and SHALL be registered as a set-capable consumer (Role B) in §5
of `skills/ptp-change-selector/SKILL.md`. When the selector resolves to more than one change, the
command SHALL operate on every resolved change in `(epic, story)` ascending order.

#### Scenario: epic:all selector resolves to all active changes

- **WHEN** `/ptp:archive-and-deploy epic:all` is invoked
- **THEN** the command resolves the selector through `ptp-change-selector` to all active changes
  across every epic in `(epic, story)` ascending order (legacy/unprefixed appended after) and treats
  that resolved set as the changes to archive

#### Scenario: epic:XXXX, bare id, and story:NN selectors resolve through the shared grammar

- **WHEN** `/ptp:archive-and-deploy` is invoked with `epic:XXXX`, a bare change id, or `story:NN`
- **THEN** the command resolves the selector through `ptp-change-selector` (using the resolved id(s),
  never the raw selector string) — `epic:XXXX` to every change in that epic in story order, a bare id
  to the single matching change, `story:NN` to the single unambiguous change with that story

#### Scenario: archive-and-deploy is registered as a set-capable consumer

- **WHEN** the §5 command-roles list in `skills/ptp-change-selector/SKILL.md` is read
- **THEN** `archive-and-deploy` appears in the Role B set-capable-consumers list

### Requirement: Each resolved change is archived through the existing archive gates in story order

The command SHALL archive each resolved change through the existing `/ptp:archive` gates
(tasks-complete, validation-passes, and the review-clean confirmation), in `(epic, story)` ascending
order, without weakening, reordering, or removing any gate. For each change, the interactive
confirmations (review-clean, confirm-action) SHALL be performed in the outer session before that
change's archive subagent is spawned, because the archive subagent is non-interactive. The non-interactive archive operation SHALL
run via `ptp-run-at-model` at `sonnet.medium`, one blocking foreground subagent per change in
sequence (never a parallel fan-out), and SHALL re-enforce tasks-complete and validation as hard
refusals inside the subagent.

#### Scenario: changes are archived in story order through the unweakened gates

- **WHEN** the selector resolves to multiple changes
- **THEN** the command archives each resolved change in `(epic, story)` ascending order through the
  existing archive gates, one blocking `ptp-run-at-model` subagent at `sonnet.medium` per change in
  sequence, with no gate weakened, reordered, or removed

#### Scenario: interactive confirmations stay in the outer session

- **WHEN** a resolved change is about to be archived
- **THEN** the review-clean and confirm-action confirmations are performed in the outer session
  before the archive subagent is spawned, and the spawned subagent runs only the already-confirmed,
  non-interactive archive operation (re-enforcing tasks-complete and validation as hard refusals)

### Requirement: Archive-convergence gate — deploy runs only if every change archived

The command SHALL run the deploy phase only if EVERY resolved change archived successfully. A change
fails to converge if either (a) its outer-session review-clean or confirm-action confirmation is not
given — in which case the command SHALL STOP before that change's archive subagent is spawned — or
(b) its archive subagent returns a gate-refusal terminal state. In either case the command SHALL STOP
before the deploy phase and SHALL report which change blocked and the gate/confirmation it failed. The
command SHALL NOT perform a partial deploy after a failed archive.

#### Scenario: all archives succeed, deploy proceeds

- **WHEN** every resolved change reaches the `completed` archive terminal state
- **THEN** the command proceeds into the deploy phase

#### Scenario: an archive refusal stops the command before deploy and names the blocking change

- **WHEN** any resolved change's archive subagent returns a `refused` terminal state (its re-enforced
  hard gates finding unchecked tasks or failing `openspec validate`)
- **THEN** the command STOPs before the deploy phase, reports which change blocked and the gate it
  failed, and does NOT deploy — no partial deploy occurs

#### Scenario: an outer confirmation that is not given stops the command before deploy

- **WHEN** a resolved change's outer-session review-clean or confirm-action confirmation is not given
- **THEN** the command STOPs before that change's archive subagent is spawned, reports which change
  blocked and the confirmation it failed, and does NOT deploy — no partial deploy occurs

### Requirement: Deploy runs exactly once at the end on the current branch

After full archive convergence, the command SHALL run the deploy exactly once, on the current feature
branch, by reusing the `ptp-deploy` flow via `ptp-run-at-model` at `sonnet.medium`. The deploy SHALL
operate on the branch (not per change) and SHALL run inline at one nesting level: because nesting is
one level only, the wrapped `ptp-deploy` SHALL resolve its PR-stage and deploy-stage fix loops inline
and SHALL NOT spawn a nested fix subagent.

#### Scenario: deploy runs once regardless of how many changes were archived

- **WHEN** the selector resolved to several changes and all archived successfully
- **THEN** the command runs a single deploy on the current feature branch (not one deploy per change),
  reusing `ptp-deploy` via `ptp-run-at-model` at `sonnet.medium`

#### Scenario: deploy runs inline at one nesting level

- **WHEN** the deploy phase runs and `ptp-deploy` needs to resolve a PR-stage or deploy-stage fix loop
- **THEN** that fix work is resolved inline within the deploy subagent (no second nested spawn),
  keeping nesting at one level

### Requirement: Outer abort-preconditions — refuses on master/main, requires gh auth, does not cut a branch

Before any subagent is spawned, the command SHALL run its outer abort-preconditions in the outer
session: it SHALL refuse to run when HEAD is `master`/`main`, and SHALL STOP when `gh` is not
authenticated. A guaranteed abort SHALL NOT spawn a subagent. The command SHALL NOT cut a feature
branch — the documented `ptp-branch-guard` deploy exemption — and operates on the already-cut current
feature branch.

#### Scenario: stops when gh is not authenticated

- **WHEN** `/ptp:archive-and-deploy` is invoked while `gh` is not authenticated
- **THEN** the command STOPs in the outer session before spawning any subagent or archiving anything,
  with `gh auth login` guidance

#### Scenario: refuses on master/main

- **WHEN** `/ptp:archive-and-deploy` is invoked while HEAD is `master` or `main`
- **THEN** the command STOPs before archiving anything (nothing to deploy from the base branch) and
  does not cut a branch

#### Scenario: does not cut a branch on a feature branch

- **WHEN** `/ptp:archive-and-deploy` is invoked while HEAD is on a feature branch
- **THEN** the command operates on that existing feature branch and does not cut a new branch (deploy
  exemption per `ptp-branch-guard`)

### Requirement: Empty selector defers to archive's existing default

When invoked with an empty selector, the command SHALL defer to archive's existing empty default /
disambiguation behavior and SHALL NOT silently archive every change.

#### Scenario: empty selector defers to archive's disambiguation, not silent archive-all

- **WHEN** `/ptp:archive-and-deploy` is invoked with no selector
- **THEN** the command defers to archive's existing empty default (the `openspec list`
  disambiguation) and does not silently archive all changes nor auto-substitute `epic:all`

### Requirement: Never self-approves a PR

The command SHALL NOT self-approve a PR and SHALL NOT `--admin`-bypass a required approval. A required,
unmet approval surfaced by the deploy phase SHALL be relayed as a needs-human-action state carrying the
reason, the PR URL, and the `/ptp:deploy-pr-approved` follow-up command.

#### Scenario: required approval surfaces as needs-human-action

- **WHEN** the deploy phase reaches a state where branch protection requires an approving review that
  is not present
- **THEN** the command relays a needs-human-action terminal state with the reason, the PR URL, and the
  exact follow-up command `/ptp:deploy-pr-approved`, and does NOT self-approve or `--admin`-bypass
