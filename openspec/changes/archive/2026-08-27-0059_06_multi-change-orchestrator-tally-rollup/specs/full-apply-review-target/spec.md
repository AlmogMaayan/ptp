# full-apply-review-target Specification Delta

## ADDED Requirements

### Requirement: The workflow threads each story's review tally to its launcher

`workflows/ptp-full-apply.js`'s `REVIEW_SCHEMA` SHALL carry an **optional** `reviewTally` object —
the reviewer-keyed tally `0059_01_review-cycle-tally-capture` defines — so a review agent's returned
tally survives the structured-result boundary. It SHALL NOT be added to the schema's `required` list,
and no gate SHALL read it: `terminalState` remains the only gate key and `BOTH_PHASES_DONE` its only
gate-success value.

Each story record the workflow returns **for a story whose review call was reached** — the records
carrying `applyOk: true`, exactly the records that carry `fixCounts` today — SHALL carry a
`reviewTally` field derived from the **final** review result for that story (the escalated run's when
an escalation was honored), set to the string `"unknown"` when that result is absent or carries no
tally — never to zeroes. The apply-failure record, which carries no `fixCounts` today because no
review ran, SHALL likewise carry **no** `reviewTally` field: its story lands in the `never-started`
bucket, which renders no table, so a field there would assert a review that never happened. The first
run's result,
including its own tally, SHALL remain available under the existing `reviewEscalatedFrom` field, which
is unchanged. The workflow SHALL read no file for a tally: its sandbox has no file access, so the
returned value is the only in-run source.

The workflow's `args`, its agent prompts, its `timings` entries, its telemetry gating, and its halt
and escalation rules SHALL be unchanged by this requirement, so a launch that supplies nothing new
behaves exactly as before.

#### Scenario: A returned tally reaches the story record

- **WHEN** a story's review agent returns a `reviewTally` object with its `BOTH_PHASES_DONE` result
- **THEN** the workflow's story record for that story carries that tally, the run continues to the
  next story, and no gate decision is affected

#### Scenario: A missing tally becomes unknown, not zeroes

- **WHEN** a story's review result is `null`, or carries no `reviewTally`
- **THEN** the story record's `reviewTally` is the string `"unknown"`, and the halt decision is taken
  exactly as it is today

#### Scenario: An apply-failure record carries no tally field at all

- **WHEN** a story's apply does not complete, so its review call is never reached and the workflow
  pushes the apply-failure record
- **THEN** that record carries no `reviewTally` field, exactly as it carries no `fixCounts` field
  today, and the halt decision is taken exactly as it is today

#### Scenario: An escalated story records the escalated run's tally

- **WHEN** a story's review escalates once and the escalated run returns a tally
- **THEN** the story record's `reviewTally` is the escalated run's, and the first run's result and
  tally remain under `reviewEscalatedFrom`

### Requirement: The three-bucket report renders one review-tally table per story

`skills/ptp-full-apply/SKILL.md`'s terminal report SHALL render, for every story it reports as
`processed` or `applied (review pending)`, one review-tally table in the shared format defined by
`0059_02_review-tally-table-format`, placed with that story's existing per-story outcome row and
emitted in the report's existing story order. The three buckets, the outcome table's existing
columns, the resume command, and the per-story `/ptp:archive` recommendation SHALL be unchanged: the
tables are slotted into that report, never replacing it, and no new bucket, column vocabulary, or
persisted file is introduced.

The tally SHALL be resolved in this order: (1) the story record's `reviewTally` from the workflow
return; (2) when that is `"unknown"` **and** the story's review was spawned — which the record states
as `applyOk` true — the `reviewTally` persisted on `openspec/changes/<id>/stages/code.json` per
`0059_03_review-tally-in-stage-markers`, read by this skill, which holds `Bash`, and rendered with an
explicit marker-sourced label; (3) otherwise `unknown` per the shared format's unknown rule. A read
error, a missing marker, or a marker carrying no `reviewTally` SHALL resolve to `unknown` and SHALL
NOT crash, halt, or alter any story's bucket.

A story in the `never-started` bucket SHALL render **no** table and SHALL NOT be read for a marker,
because any marker present there records an earlier run's review. An escalated story SHALL render the
escalated run's tally as its table and SHALL surface the first run's tally alongside it rather than
summing the two.

The report's rendering SHALL be a function of the joined per-story results and the resolved tallies
alone, so two runs with identical joined results **and** identical resolved tallies render
byte-identical tables. Because a `"unknown"` record resolves against whatever
`stages/code.json` holds at read time, identical joined results alone do not guarantee identical
output, and this requirement does not claim they do.

#### Scenario: A returned tally is rendered without reading the marker

- **WHEN** a processed story's record carries a `reviewTally` that is a tally object rather than the
  string `"unknown"`
- **THEN** its row is followed by that story's tally table, and no `stages/code.json` read is
  performed for it

#### Scenario: A missing return falls back to the stage marker

- **WHEN** a story whose apply completed has a story-record `reviewTally` of `"unknown"` and its
  `openspec/changes/<id>/stages/code.json` carries a `reviewTally`
- **THEN** the report renders that persisted tally, labelled as sourced from the stage marker

#### Scenario: Neither source yields a tally

- **WHEN** a story's record carries `"unknown"` and its stage marker is absent, unreadable, or
  carries no `reviewTally`
- **THEN** the row renders `unknown`, the run's buckets and resume command are unaffected, and
  nothing crashes

#### Scenario: A never-started story gets no table and no marker read

- **WHEN** stories after the halt point were never run
- **THEN** they stay in the `never-started` bucket with no tally table, and no `stages/code.json` is
  read for them
