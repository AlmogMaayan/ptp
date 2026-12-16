## ADDED Requirements

### Requirement: `/ptp:archive-and-merge-to-master` resolves its selector via the shared grammar

The `/ptp:archive-and-merge-to-master` command SHALL resolve its change argument through the shared
`ptp-change-selector` grammar as a set-capable consumer, accepting the `epic:all`, `epic:XXXX`, bare
id, and `story:NN` selector forms, and SHALL be registered as a set-capable consumer (Role B) in §5
of `skills/ptp-change-selector/SKILL.md`. When the selector resolves to more than one change, the
command SHALL operate on every resolved change in `(epic, story)` ascending order. An empty selector
SHALL defer to `/ptp:archive`'s existing empty default (the `openspec list` disambiguation) and SHALL
NOT silently archive every change.

#### Scenario: epic:all selector resolves to all active changes

- **WHEN** `/ptp:archive-and-merge-to-master epic:all` is invoked
- **THEN** the command resolves the selector through `ptp-change-selector` to all active changes
  across every epic in `(epic, story)` ascending order and treats that resolved set as the changes to
  archive

#### Scenario: empty selector defers to archive's disambiguation, not silent archive-all

- **WHEN** `/ptp:archive-and-merge-to-master` is invoked with no selector
- **THEN** the command defers to `/ptp:archive`'s existing empty default and does not silently archive
  all changes nor auto-substitute `epic:all`

### Requirement: Each resolved change is archived through the existing archive gates, gated by convergence

The command SHALL archive each resolved change through the existing `/ptp:archive` gates
(tasks-complete, validation-passes, and the review-clean confirmation at the resolved
`review.minSeverity`), in `(epic, story)` ascending order, without weakening, reordering, or removing
any gate — one blocking `ptp-run-at-model` subagent at `sonnet.medium` per change in sequence, never a
parallel fan-out. The command SHALL run the merge phase only if EVERY resolved change reaches the
`completed` archive terminal state; the first blocking change — an outer gate failure, a withheld
confirmation, or an archive-subagent refusal — SHALL STOP the whole command before the merge phase,
naming the blocking change and the gate/confirmation it failed. There SHALL be no partial merge after
a failed archive.

#### Scenario: all archives succeed, merge proceeds

- **WHEN** every resolved change reaches the `completed` archive terminal state
- **THEN** the command proceeds into the merge phase

#### Scenario: an archive refusal stops the command before merge and names the blocking change

- **WHEN** any resolved change's archive subagent returns a `refused` terminal state
- **THEN** the command STOPs before the merge phase, reports which change blocked and the gate it
  failed, and does NOT merge — no partial merge occurs

### Requirement: Merge runs exactly once, in merge-only mode, on the current branch

After full archive convergence, the command SHALL invoke the `ptp-deploy` skill exactly once, via
`ptp-run-at-model` at `sonnet.medium`, with start phase `commit` and mode `merge-only` — the same
mode `/ptp:merge-to-master` drives (`commit → pr → fix → merge → land`, skipping the `deploy` and
`deploy-fix` phases by design) — never mode `deploy`. The merge SHALL operate on the current feature
branch (not per change) and SHALL run inline at one nesting level, resolving any PR-stage fix loop
inline without spawning a nested fix subagent.

#### Scenario: merge runs once in merge-only mode regardless of how many changes were archived

- **WHEN** the selector resolved to several changes and all archived successfully
- **THEN** the command runs `ptp-deploy` exactly once, start phase `commit`, mode `merge-only`, on the
  current feature branch — never mode `deploy`, and never once per archived change

#### Scenario: a required approval surfaces as needs-human-action, never self-approved

- **WHEN** the merge phase reaches a state where branch protection requires an approving review that
  is not present
- **THEN** the command relays a `needs-human-action` terminal state with the reason, the PR URL, and
  the follow-up "re-run `/ptp:archive-and-merge-to-master`" — and does NOT self-approve or
  `--admin`-bypass

### Requirement: Outer abort-preconditions — refuses on master/main, requires gh auth, does not cut a branch

Before any subagent is spawned, the command SHALL run its outer abort-preconditions in the outer
session: it SHALL refuse to run when HEAD is `master`/`main`, and SHALL STOP when `gh` is not
authenticated. A guaranteed abort SHALL NOT spawn a subagent. The command SHALL NOT cut a feature
branch — the documented `ptp-branch-guard` deploy exemption — and operates on the already-cut current
feature branch.

#### Scenario: refuses on master/main

- **WHEN** `/ptp:archive-and-merge-to-master` is invoked while HEAD is `master` or `main`
- **THEN** the command STOPs before archiving anything and does not cut a branch
