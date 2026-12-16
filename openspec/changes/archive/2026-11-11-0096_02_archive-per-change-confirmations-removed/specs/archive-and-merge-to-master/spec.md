## MODIFIED Requirements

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
