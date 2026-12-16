## MODIFIED Requirements

<!-- Written against the post-0101_02_prompt-fix-lesson-recording text of this requirement; apply and archive it after 0101_02. 0101_02's wording wins for every sentence this slice does not add (tasks.md 1.1 re-bases this block onto it). This slice adds only the read-back paragraph and the read-back scenario. -->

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

On every turn of either command, the outer session SHALL run `ptp-learn`'s `--list-insights` operation
before the main run and SHALL pass non-empty output verbatim as `ptp-run-at-model` part (j). The main
run SHALL apply part (j) only to the assumptions and open questions it records.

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

#### Scenario: A correction under learn-and-use receives stored insights

- **WHEN** `/ptp:prompt-fix <correction>` runs with `learning-mode` `learn-and-use` and stored lessons
- **THEN** the main run's prompt carries part (j), and each insight it adopts is named in the
  restatement as `Assumed from learned insight <id>`
