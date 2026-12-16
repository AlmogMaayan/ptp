## MODIFIED Requirements

### Requirement: `/ptp:prompt-fix` corrects the held understanding

ptp SHALL provide a command `/ptp:prompt-fix` that takes a correction or clarification and updates the
understanding accumulated from the same conversation's prior `/ptp:prompt` / `/ptp:prompt-fix` turns,
then restates the updated understanding. It SHALL be owned by the same `ptp-prompt-draft` skill.

It SHALL write no file unless `learning-mode` is not `off`, and then only the lesson append of *`/ptp:prompt-fix` records a lesson when learning is on* and that append's input file outside the repository tree.

#### Scenario: A correction updates the restated understanding

- **WHEN** `/ptp:prompt-fix <correction>` is invoked after a prior `/ptp:prompt` turn in the same
  conversation and `learning-mode` resolves to `off`
- **THEN** the assistant merges the correction into its held understanding and restates the updated
  version, still writing no file

### Requirement: Both commands run their restatement through ptp-run-at-model

`/ptp:prompt` and `/ptp:prompt-fix` SHALL run their restatement work — reading the request or
correction and the accumulated understanding, and producing the structured restatement — through the
`ptp-run-at-model` skill in one foreground main run at a **resolved target** (`opus.high` by default,
or a valid caller-side `model:` override), rather than inline at the session's model. Neither command
runs the branch guard, so the wrap's branch-guard step is a no-op and no branch is cut.

That dispatch SHALL be carried as an imperative `## Run at model` section of
`skills/ptp-prompt-draft/SKILL.md`, not by `commands/prompt.md` or `commands/prompt-fix.md`, which
stay thin front doors carrying only `## Arguments`, `## Owner`, and `## Report` (a non-normative
`argument-hint` or `## Arguments` pointer is permitted).

Because the main run is non-interactive, `AskUserQuestion` SHALL NOT be used inside the restatement
work: the main run SHALL list its assumptions and open questions inside the restatement it returns,
and the **outer session**, after relaying that restatement per *Result relay*, SHALL perform the
"confirm, or correct via `/ptp:prompt-fix`" ask. The accumulated understanding SHALL continue to live
only in the outer session's context — the outer session passes the prior understanding into the main
run's prompt, and the main run holds no cross-turn state. The main run SHALL write no file.
`/ptp:prompt` SHALL write no file.  `/ptp:prompt-fix` SHALL write only what *`/ptp:prompt-fix` corrects the held understanding* permits.  Neither
command SHALL auto-invoke a downstream producer.

#### Scenario: The restatement runs in an opus.high main run and writes no file

- **WHEN** `/ptp:prompt <free text>` is invoked while the session is on a different model
- **THEN** the restatement is produced in one foreground `opus.high` `ptp-run-at-model` main run and
  relayed, no branch is cut, and no file is written

#### Scenario: AskUserQuestion is not used inside the main run; the outer session asks after the relay

- **WHEN** the main run reaches a real choice it would once have asked about
- **THEN** it records the assumption or open question inside its restatement rather than pausing, and
  the outer session raises the confirm-or-correct ask only after relaying the restatement

#### Scenario: The dispatch is wired in the owning skill, not the command file

- **WHEN** a reader looks for the instruction that invokes `ptp-run-at-model` for either command
- **THEN** it is an imperative section of `skills/ptp-prompt-draft/SKILL.md`, and each command file
  still carries only `## Arguments`, `## Owner`, and `## Report`, restating no dispatch policy

#### Scenario: A recording prompt-fix main run still writes no file

- **WHEN** `/ptp:prompt-fix` runs a correcting turn with `learning-mode` set to `learn-only`
- **THEN** the main run returns its restatement and insights as text and writes no file, and only the outer session appends the lesson

## ADDED Requirements

### Requirement: `/ptp:prompt-fix` records a lesson when learning is on

On a correcting turn, the outer session SHALL resolve `learning-mode` before the main run.  Unless it is `off`, the main run SHALL return, after its restatement, a specific insight, a general insight derived from it, and a scope (`general` or `project-specific`).

The outer session SHALL take Reference as the restatement it relayed on the previous turn and Response as the token-stripped correction, word for word.  It SHALL relay the restatement, then append the lesson through `ptp-learn` and report its id, paths, any named fallback and git case, before the confirm-or-correct ask.

The first-request fallback SHALL record nothing in any mode.  Missing insights, a failed mode resolution, or a failed append SHALL add one report line and never hide the restatement.

#### Scenario: A correcting turn records both copies

- **WHEN** a correcting `/ptp:prompt-fix` runs under `learn-and-use`
- **THEN** the project file and the user file each gain one lesson with one shared id, the prior restatement as Reference and the correction as Response

#### Scenario: The first-request fallback records nothing

- **WHEN** `/ptp:prompt-fix` runs with no prior understanding and `learning-mode` is not `off`
- **THEN** it restates the request as a first request and writes no file

#### Scenario: Missing insights record nothing

- **WHEN** the main run returns no `## Lesson insights` section
- **THEN** the restatement is still relayed, nothing is appended, and one report line says so
