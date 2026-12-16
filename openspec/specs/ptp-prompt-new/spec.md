# ptp-prompt-new Specification

## Purpose
TBD - created by archiving change 0102_01_add-prompt-new-command. Update Purpose after archive.

## Requirements

### Requirement: `/ptp:prompt-new` discards the held understanding and restates a new request

ptp SHALL provide a command `/ptp:prompt-new "<free text>"`.  `commands/prompt-new.md` SHALL be a thin front door carrying only `## Arguments`, `## Owner` and `## Report`.  Its contract SHALL be owned by `skills/ptp-prompt-new/SKILL.md`, which declares `Owns command: /ptp:prompt-new`, and the `skills/ptp/SKILL.md` router SHALL map the command to that skill.

The outer session SHALL print one fixed line saying the earlier understanding is discarded.  It SHALL then run `/ptp:prompt` steps 2 to 4 of `skills/ptp-prompt-draft/SKILL.md` on the token-stripped text.

The main run's prompt SHALL carry no part of the understanding held before this turn.  When nothing is held, the command SHALL behave as `/ptp:prompt` and SHALL NOT refuse.

When the token-stripped text is empty or whitespace only, the command SHALL forget only.  It SHALL start no read-back and no main run, and it SHALL report that nothing is held and that `/ptp:prompt` is next.

It SHALL write no file, record no lesson, run no branch guard, and invoke no other command.

#### Scenario: A new request replaces the old one

- **WHEN** `/ptp:prompt "add export"` and a `/ptp:prompt-fix` ran, and then `/ptp:prompt-new "rename the config key"` runs
- **THEN** the discard line is printed, the main run's prompt carries the new text and no earlier restatement, and the restatement describes only the rename

#### Scenario: Nothing held behaves like /ptp:prompt

- **WHEN** `/ptp:prompt-new "<text>"` is the first prompt turn in the conversation
- **THEN** it restates the text as `/ptp:prompt` would and does not refuse

#### Scenario: Empty text forgets only

- **WHEN** `/ptp:prompt-new` runs with no text after the token strip
- **THEN** no read-back or main run starts, no file is written, and the report says nothing is held and names `/ptp:prompt`

### Requirement: `/ptp:prompt-new` honors the caller-side model: override token

`/ptp:prompt-new` SHALL accept the optional `model:<model>.<effort>` token, parsed and stripped as its first outer-session step.  The skill SHALL reference `ptp-run-at-model`'s override-token section and SHALL NOT restate it.  Without a valid token, the target SHALL be the `prompt` family target of `skills/ptp-run-at-model/references/family-default-target.md`.

An invalid or duplicate token SHALL STOP before the discard line, and the held understanding SHALL stay as it was.  Once the arguments parse, the reset SHALL hold even when the main run fails, so nothing is held after a failed run.

The `model:` and `codex-model:` caller lists of `skills/ptp-run-at-model/SKILL.md` and `references/codex-model-token.md` SHALL name `/ptp:prompt-new`.  The Spawn-site audit `opus.high` row SHALL name the command and `ptp-prompt-new`.

#### Scenario: A valid override sets the target

- **WHEN** `/ptp:prompt-new model:sonnet.medium "<text>"` runs
- **THEN** the main run executes at `sonnet.medium` against the token-stripped text

#### Scenario: An invalid token forgets nothing

- **WHEN** `/ptp:prompt-new model:gpt5.high "<text>"` runs after a `/ptp:prompt` turn
- **THEN** the command STOPs with no discard line and no main run, and a later `/ptp:prompt-write` still persists the earlier understanding

#### Scenario: A failed main run keeps the reset

- **WHEN** `/ptp:prompt-new "<text>"` parses and its main run fails
- **THEN** nothing is held, and a later `/ptp:prompt-write` STOPs
