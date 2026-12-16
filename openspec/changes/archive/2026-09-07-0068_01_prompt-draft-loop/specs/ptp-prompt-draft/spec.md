# ptp-prompt-draft Specification

## ADDED Requirements

### Requirement: `/ptp:prompt` restates the assistant's understanding conversationally

ptp SHALL provide a command `/ptp:prompt` that takes a free-text request and, in the main session
(no subagent dispatch, no `ptp-run-at-model` wrap), restates its understanding of what the user wants
back to them as a short structured summary, without writing any file. Its contract SHALL be owned by
a new skill at `skills/ptp-prompt-draft/SKILL.md`; `commands/prompt.md` SHALL be a thin front door.

#### Scenario: A first pass restates understanding

- **WHEN** `/ptp:prompt <free text>` is invoked
- **THEN** the assistant restates its understanding of the request in the same turn, asks the user to
  confirm or correct it, and writes no file

### Requirement: `/ptp:prompt-fix` corrects the held understanding

ptp SHALL provide a command `/ptp:prompt-fix` that takes a correction or clarification and updates the
understanding accumulated from the same conversation's prior `/ptp:prompt` / `/ptp:prompt-fix` turns,
then restates the updated understanding. It SHALL be owned by the same `ptp-prompt-draft` skill.

#### Scenario: A correction updates the restated understanding

- **WHEN** `/ptp:prompt-fix <correction>` is invoked after a prior `/ptp:prompt` turn in the same
  conversation
- **THEN** the assistant merges the correction into its held understanding and restates the updated
  version, still writing no file

### Requirement: Both commands are ordinary interactive commands, not part of the autonomous pipeline

Neither `/ptp:prompt` nor `/ptp:prompt-fix` SHALL run the `ptp-branch-guard` preamble (neither writes
a tracked artifact) nor wrap its work in `ptp-run-at-model` (the point is a direct, low-latency
conversational turn, not a deterministic-model background run). `AskUserQuestion` use is permitted.

#### Scenario: No branch is cut and no background run is spawned

- **WHEN** either command runs on `master` with a dirty or clean working tree
- **THEN** no branch is created or switched, and no `ptp-run-at-model` main run is started
