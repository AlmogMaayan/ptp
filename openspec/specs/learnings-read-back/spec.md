# learnings-read-back Specification

## Purpose
TBD - created by archiving change 0101_04_learnings-read-back. Update Purpose after archive.

## Requirements

### Requirement: The insight listing merges both learnings files into one block

`scripts/ptp-learn.js` SHALL provide a read-only `--list-insights` operation.  It SHALL resolve `learning-mode` and the two learnings paths through the `ptp-learn` resolver, and it SHALL print nothing when the mode is `off` or `learn-only`.

Under `learn-and-suggest` or `learn-and-use` it SHALL read the project file and the user file with no cap.  It SHALL parse lessons in the `ptp-learn` format of *Lessons use one append-only Markdown format*, finding each lesson heading with the exported `LESSON_HEADING_RE`.

It SHALL list project lessons first, in file order, then user lessons in file order.  A user lesson whose lesson id matches a project lesson SHALL be dropped, so the project copy wins.  When both paths are the same file, the file SHALL be read once.

A missing or unreadable file and a lesson with no insight SHALL add nothing and never fail the operation.  With no insight left, it SHALL print nothing.  Otherwise it SHALL print the part (j) block that `skills/ptp-run-at-model/references/learnings-readback.md` defines.

It SHALL write no file and SHALL exit 0 except on a usage error or a crash.

#### Scenario: The project copy wins on a shared lesson id

- **WHEN** the project file and the user file both hold lesson id `20261123T141502Z-a3f9c1`
- **THEN** the block lists that id once, with the project insight and the `project` label

#### Scenario: Off and learn-only read nothing back

- **WHEN** `learning-mode` resolves to `off` or `learn-only`
- **THEN** the operation prints nothing and exits 0, even when both files hold lessons

#### Scenario: One shared file is read once

- **WHEN** the project path and the user path resolve to the same file
- **THEN** each lesson in it is listed once, labelled `shared`

### Requirement: Only the assumption-stating runs receive read-back

The outer session of `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new` when it starts a main run, `/ptp:prompt-full`, `/ptp:prompt-fix-full`, `/ptp:brainstorm`, `/ptp:brainstorm-only`, Phase A of `ptp-brainstorm-full`, and `/ptp:brainstorm-decompose` beat 3 SHALL run the `--list-insights` operation before its (first) main run.  It SHALL pass non-empty output verbatim as `ptp-run-at-model` part (j), and SHALL pass no part (j) on empty output.

`/ptp:brainstorm-decompose` SHALL run the listing once and hand the same block to every beat-3 member, under either `roles.main`.

`/ptp:brainstorm-decompose` beat 2, `/ptp:plan-multiple`, `/ptp:plan`'s inline brainstorm, `ptp-brainstorm-full` Phase B and the `ptp-prompt-full` review run SHALL NOT receive part (j).

A non-zero exit of the listing SHALL NOT stop the command.  The caller SHALL omit part (j) and print the single line `learned insights omitted: <reason>`.

`skills/ptp-learn/SKILL.md` SHALL own this caller list and these exclusions in a `## Read-back` section.

#### Scenario: A brainstorm under learn-and-suggest receives the insights

- **WHEN** `/ptp:brainstorm` runs with `learning-mode` `learn-and-suggest` and stored lessons
- **THEN** its main run's prompt carries part (j) with those insights and the suggest rule

#### Scenario: A default-config brainstorm is unchanged

- **WHEN** `/ptp:brainstorm` runs with `learning-mode` unset
- **THEN** no part (j) is passed, no line is added, and the prompt is byte-identical to today's

#### Scenario: Phase B gets no insights

- **WHEN** `/ptp:brainstorm-full` runs under `learn-and-use`
- **THEN** Phase A carries part (j) and Phase B does not

#### Scenario: A failed listing never stops the command

- **WHEN** the listing exits non-zero
- **THEN** the caller prints `learned insights omitted: <reason>`, passes no part (j), and continues

#### Scenario: A first-request fallback still reads back

- **WHEN** `/ptp:prompt-fix` or `/ptp:prompt-fix-full` runs with nothing held and insights to list
- **THEN** its restatement run carries part (j), as on every turn
