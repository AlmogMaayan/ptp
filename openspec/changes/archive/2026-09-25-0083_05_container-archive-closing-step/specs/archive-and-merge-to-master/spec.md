## ADDED Requirements

### Requirement: Phase A ends with the container closing step

`/ptp:archive-and-merge-to-master` SHALL run `/ptp:archive`'s container closing step at the end of Phase A, after its story loop finishes or stops at a blocker, and before the archive-convergence gate.  The gate SHALL key only on story terminal states.  A failed or skipped container move SHALL be reported and SHALL NOT block the merge phase.

#### Scenario: A container move failure does not block the merge

- **WHEN** every resolved story archives and the container move fails because its target exists
- **THEN** the failure is reported and the merge phase still runs

#### Scenario: A lone container run still reaches the merge

- **WHEN** `/ptp:archive-and-merge-to-master epic:0090` runs and the only folder of epic `0090` is `0090_00_x`
- **THEN** no story is archived, `0090_00_x` moves to `openspec/epics_00/`, and the merge phase runs

## MODIFIED Requirements

### Requirement: Each resolved change is archived through the existing archive gates, gated by convergence

The command SHALL archive each resolved change through the existing `/ptp:archive` gates
(tasks-complete, validation-passes, and the review-clean confirmation at the resolved
`review.minSeverity`), in `(epic, story)` ascending order, without weakening, reordering, or removing
any gate — one blocking `ptp-run-at-model` subagent at `sonnet.medium` per change in sequence, never a
parallel fan-out. The command SHALL run the merge phase only if EVERY resolved change reaches the
`completed` archive terminal state; the first blocking change — an outer gate failure, a withheld
confirmation, or an archive-subagent refusal — SHALL end the story loop, and after the Phase A
container closing step the command SHALL STOP before the merge phase, naming the blocking change and
the gate/confirmation it failed. There SHALL be no partial merge after a failed archive.

#### Scenario: all archives succeed, merge proceeds

- **WHEN** every resolved change reaches the `completed` archive terminal state
- **THEN** the command proceeds into the merge phase

#### Scenario: an archive refusal stops the command before merge and names the blocking change

- **WHEN** any resolved change's archive subagent returns a `refused` terminal state
- **THEN** the story loop ends, the container closing step runs, and the command STOPs before the
  merge phase, reports which change blocked and the gate it failed, and does NOT merge — no partial
  merge occurs
