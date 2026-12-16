## MODIFIED Requirements

### Requirement: `/ptp:prompt-write` persists the accumulated understanding to `prompt.md`

ptp SHALL provide a command `/ptp:prompt-write` that takes the held understanding of `ptp-prompt-draft`'s *The held understanding starts at the latest `/ptp:prompt-new` turn* and writes it to a
`prompt.md` file. Its contract SHALL be owned by a new skill at `skills/ptp-prompt-write/SKILL.md`;
`commands/prompt-write.md` SHALL be a thin front door. If no understanding is held in
the current conversation, it SHALL STOP and say so rather than writing an empty or fabricated file.

#### Scenario: No prior /ptp:prompt conversation

- **WHEN** `/ptp:prompt-write` is invoked with no prior `/ptp:prompt`, `/ptp:prompt-new` or `/ptp:prompt-fix`
  turn in the same conversation
- **THEN** the command STOPs, writes no file, and reports that nothing has been accumulated yet

#### Scenario: A lone empty reset holds nothing

- **WHEN** `/ptp:prompt "A"` and then an empty `/ptp:prompt-new` ran, and `/ptp:prompt-write` is invoked
- **THEN** the command STOPs, writes no file, and reports that nothing is held
