## MODIFIED Requirements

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
