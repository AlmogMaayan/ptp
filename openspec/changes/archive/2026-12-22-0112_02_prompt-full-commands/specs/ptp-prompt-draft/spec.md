## MODIFIED Requirements

### Requirement: The held understanding starts at the latest `/ptp:prompt-new` turn

`skills/ptp-prompt-draft/SKILL.md` SHALL define the held understanding once.  It is what the conversation's `/ptp:prompt`, `/ptp:prompt-new`, `/ptp:prompt-fix`, `/ptp:prompt-full` and `/ptp:prompt-fix-full` turns established, counting from the latest `/ptp:prompt-new` turn that printed its discard line, that turn included.  With no such turn, all SHALL count.  A `-full` turn establishes the text it relays.

Each use of the accumulated understanding in the prompt skills SHALL mean the held understanding, and each consumer SHALL cite that term instead of listing commands: both fix commands, and the STOP, epic `<desc>` and payload of the write commands.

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

#### Scenario: A reviewed restatement is what is held

- **WHEN** `/ptp:prompt-full "A"` relays a restatement its review changed, and then `/ptp:prompt-write` runs
- **THEN** it writes the reviewed text, not the draft
