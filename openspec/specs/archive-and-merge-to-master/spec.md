# archive-and-merge-to-master Specification

## Purpose
TBD - created by archiving change 0063_01_archive-and-merge-to-master. Update Purpose after archive.

## Requirements

### Requirement: Each resolved change is archived through the existing archive gates, gated by convergence

The command SHALL archive each resolved change through the existing `/ptp:archive` gates
(tasks-complete and validation-passes), in `(epic, story)` ascending order, without weakening,
reordering, or removing any gate — one blocking `ptp-run-at-model` subagent at `sonnet.medium` per
change in sequence, never a parallel fan-out. For each change, the outer session SHALL print
`/ptp:archive`'s review-assumed-clean notice and action summary notice before the spawn, and SHALL
ask no confirmation question. The command SHALL run the merge phase only if EVERY resolved change reaches the
`completed` archive terminal state; the first blocking change — an outer gate failure or an
archive-subagent refusal — SHALL end the story loop, and after the Phase A
container closing step the command SHALL STOP before the merge phase, naming the blocking change and
the gate it failed. There SHALL be no partial merge after a failed archive.

#### Scenario: all archives succeed, merge proceeds

- **WHEN** every resolved change reaches the `completed` archive terminal state
- **THEN** the command proceeds into the merge phase

#### Scenario: an archive refusal stops the command before merge and names the blocking change

- **WHEN** any resolved change's archive subagent returns a `refused` terminal state
- **THEN** the story loop ends, the container closing step runs, and the command STOPs before the
  merge phase, reports which change blocked and the gate it failed, and does NOT merge — no partial
  merge occurs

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

### Requirement: Phase A ends with the container closing step

`/ptp:archive-and-merge-to-master` SHALL run `/ptp:archive`'s container closing step at the end of Phase A, after its story loop finishes or stops at a blocker, and before the archive-convergence gate.  The gate SHALL key only on story terminal states.  A failed or skipped container move SHALL be reported and SHALL NOT block the merge phase.

#### Scenario: A container move failure does not block the merge

- **WHEN** every resolved story archives and the container move fails because its target exists
- **THEN** the failure is reported and the merge phase still runs

#### Scenario: A lone container run still reaches the merge

- **WHEN** `/ptp:archive-and-merge-to-master epic:0090` runs and the only folder of epic `0090` is `0090_00_x`
- **THEN** no story is archived, `0090_00_x` moves to `openspec/epics_00/`, and the merge phase runs

### Requirement: `/ptp:archive-and-merge-to-master` resolves its selector, an empty one as epic:all

The `/ptp:archive-and-merge-to-master` command SHALL resolve its change argument through the shared `ptp-change-selector` grammar as a set-capable consumer, accepting the `epic:all`, `epic:XXXX`, bare id, and `story:NN` selector forms, and SHALL be registered as a set-capable consumer (Role B) in §5 of `skills/ptp-change-selector/SKILL.md`.  When the selector resolves to more than one change, the command SHALL operate on every resolved change in `(epic, story)` ascending order.

An empty selector SHALL resolve exactly as `epic:all`, per the archive-family resolution in `ptp-change-selector`.  The command SHALL ask no question about which change to archive.

#### Scenario: epic:all selector resolves to all active changes

- **WHEN** `/ptp:archive-and-merge-to-master epic:all` is invoked
- **THEN** the command resolves the selector through `ptp-change-selector` to all active changes across every epic in `(epic, story)` ascending order and treats that resolved set as the changes to archive

#### Scenario: empty selector resolves as epic:all

- **WHEN** `/ptp:archive-and-merge-to-master` is invoked with no selector
- **THEN** the command resolves the same changes and covered epics that `epic:all` resolves, in `(epic, story)` ascending order, and asks no question about which change to archive

#### Scenario: archive-and-merge-to-master is registered as a set-capable consumer

- **WHEN** the §5 command-roles list in `skills/ptp-change-selector/SKILL.md` is read
- **THEN** `archive-and-merge-to-master` appears in the Role B set-capable-consumers list
