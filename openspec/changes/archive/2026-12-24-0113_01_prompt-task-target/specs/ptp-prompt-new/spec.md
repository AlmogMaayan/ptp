## MODIFIED Requirements

### Requirement: `/ptp:prompt-new` honors the caller-side model: override token

`/ptp:prompt-new` SHALL accept the optional `model:<model>.<effort>` token, parsed and stripped as its first outer-session step.  The skill SHALL reference `ptp-run-at-model`'s override-token section and SHALL NOT restate it.  Without a valid token, the target SHALL be resolved per *Scored target* in `family-default-target.md`.

An invalid or duplicate token SHALL STOP before the discard line, and the held understanding SHALL stay as it was.  Once the arguments parse, the reset SHALL hold even when the main run fails, so nothing is held after a failed run.

The `model:` and `codex-model:` caller lists of `skills/ptp-run-at-model/SKILL.md` and `references/codex-model-token.md` SHALL name `/ptp:prompt-new`.  The Spawn-site audit scored-run row SHALL name the command and `ptp-prompt-new`.

#### Scenario: A valid override sets the target

- **WHEN** `/ptp:prompt-new model:sonnet.medium "<text>"` runs
- **THEN** the main run executes at `sonnet.medium` against the token-stripped text

#### Scenario: An invalid token forgets nothing

- **WHEN** `/ptp:prompt-new model:gpt5.high "<text>"` runs after a `/ptp:prompt` turn
- **THEN** the command STOPs with no discard line and no main run, and a later `/ptp:prompt-write` still persists the earlier understanding

#### Scenario: A failed main run keeps the reset

- **WHEN** `/ptp:prompt-new "<text>"` parses and its main run fails
- **THEN** nothing is held, and a later `/ptp:prompt-write` STOPs
