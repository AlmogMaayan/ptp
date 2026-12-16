## ADDED Requirements

### Requirement: The held understanding starts at the latest `/ptp:prompt-new` turn

`skills/ptp-prompt-draft/SKILL.md` SHALL define the held understanding once.  It is what the conversation's `/ptp:prompt`, `/ptp:prompt-new` and `/ptp:prompt-fix` turns established, counting from the latest `/ptp:prompt-new` turn that printed its discard line, that turn included.  With no such turn, all of those turns SHALL count.

Each use of the accumulated understanding in the prompt skills SHALL mean the held understanding.  Each consumer SHALL cite that term instead of listing commands: the `/ptp:prompt-fix` merge and first-request fallback, and the STOP, epic `<desc>` and main-run payload of `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog`.

No main run SHALL receive any part of a turn outside the held understanding.

#### Scenario: A correction after a reset merges into the new request

- **WHEN** `/ptp:prompt "A"`, `/ptp:prompt-new "B"` and then a correcting `/ptp:prompt-fix` run
- **THEN** the merge main run receives B's restatement and the correction and nothing of A, and the lesson Reference is B's restatement

#### Scenario: A correction after an empty reset is a first request

- **WHEN** `/ptp:prompt "A"`, an empty `/ptp:prompt-new` and then `/ptp:prompt-fix "C"` run
- **THEN** `/ptp:prompt-fix` restates C as a first request and records no lesson

#### Scenario: A backlog write after a reset carries only the new request

- **WHEN** `/ptp:prompt "A"`, `/ptp:prompt-new "B"` and then `/ptp:prompt-write-to-backlog` run
- **THEN** the entry body carries B's understanding and nothing of A

## MODIFIED Requirements

### Requirement: `/ptp:prompt-fix` corrects the held understanding

ptp SHALL provide a command `/ptp:prompt-fix` that takes a correction or clarification and updates the held understanding of *The held understanding starts at the latest `/ptp:prompt-new` turn*, then restates the updated understanding. It SHALL be owned by the same `ptp-prompt-draft` skill.  When nothing is held, it SHALL treat its argument as a first request, however many prompt turns came before.

It SHALL write no file unless `learning-mode` is not `off`, and then only the lesson append of *`/ptp:prompt-fix` records a lesson when learning is on* and that append's input file outside the repository tree.

#### Scenario: A correction updates the restated understanding

- **WHEN** `/ptp:prompt-fix <correction>` is invoked after a prior `/ptp:prompt` turn in the same
  conversation and `learning-mode` resolves to `off`
- **THEN** the assistant merges the correction into its held understanding and restates the updated
  version, still writing no file
