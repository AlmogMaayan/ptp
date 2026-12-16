## MODIFIED Requirements

### Requirement: The linter implements a fixed nine-code finding vocabulary

The linter SHALL emit findings drawn from exactly these eleven codes, each with the stated fixed
severity, and SHALL define no twelfth code:

| Code | Severity | Detects |
|---|---|---|
| `TLDR_MISSING` | low | no top-level file in the change directory whose name, compared without regard to case, is `tldr.md`; an advisory, so a change lacking one is not defective |
| `EFFORT_FORMAT` | high | `effort.md` absent, or whose whole content — CRLF normalized to LF and at most one trailing LF stripped — fails `^(haiku\|sonnet\|opus)\.(low\|medium\|high\|xhigh)$`; the test is whole-file, so an empty file, a trailing blank line, and a justification paragraph all fail |
| `HISTORY_SECTION` | high | a history or amendment section — a heading or bold lead-in matching `Amendment`, `Correction`, `Previously`, `Earlier draft`, `Historical record`, `What changed`, `SUPERSEDED`, or `CORRECTED`. A heading match is a signal, not a verdict: the owner permits a historical statement that a documented migration or backward-compatibility behavior depends on, so every message SHALL say so |
| `REQUIREMENT_UNCOVERED` | high | a `### Requirement:` in `specs/**/spec.md` that no task line appears to implement |
| `DUPLICATE_OWNERSHIP` | medium | a section heading owned by one artifact appearing in another, such as `brainstorm.md`'s alternatives section reappearing in `proposal.md`. The pairs SHALL follow the contract owner's table, so a heading an artifact legitimately owns — implementation-level alternatives in `design.md` — SHALL NOT be reported |
| `TASK_RATIONALE_HEAVY` | medium | a checkbox whose text, continuation lines included and fenced code excluded, exceeds the resolved `artifact.maxTaskWords` |
| `DESIGN_EMPTY` | low | a `design.md` that exists but carries no non-empty content under any heading naming a category the contract owner says `design.md` owns — decisions, implementation-level alternatives, invariants, interfaces, data flow, failure or migration behavior, or risks |
| `TASK_MANUAL_PHRASE` | low | a checkbox containing one of the `tasks-authoring` capability's published manual-task phrases |
| `BUILD_STATE_MISSING` | high | a `proposal.md` whose `## Build state` section body is not exactly one line reading `GREEN` or `RED — <what breaks> until <change-id>`; a bare `RED` fails, leaving the contiguous group's closing change unidentifiable |
| `BUDGET_EXCEEDED` | high | an artifact over a **keyed** budget — `proposal.md`, `design.md`, `tasks.md`, or the summed spec deltas — or a `tasks.md` outside the `5`–`artifact.maxTaskCount` checkbox range |
| `BUDGET_OVERRUN` | low | an artifact over a **soft** budget — today only the `tldr.md` found by the `TLDR_MISSING` name match, at the budget the contract owner states, reported under its real file name |

Two of the codes rest on published, fixed heuristics that this capability owns, so an implementation
cannot silently substitute another. `REQUIREMENT_UNCOVERED` SHALL judge coverage by distinctive-token
overlap: lowercase the requirement heading and each task line, split on runs of non-alphanumeric
characters, drop tokens shorter than four characters and a published stopword set, and treat a
requirement as covered when some task line shares at least **two** remaining tokens with it or
contains the requirement's capability directory name. `DUPLICATE_OWNERSHIP` SHALL use a fixed table of
`##`-level heading-to-owner pairs derived from the contract owner's ownership table, and SHALL report
a heading only in an artifact that does not own it. Both parameter sets — the threshold, the stopword
set, and the heading pairs — SHALL be stated in the linter source, and changing either SHALL amend
this capability.

Each finding SHALL carry its code, its severity, the artifact it concerns, a line number where one
applies, and a message. Findings SHALL be ordered by the code order of the table above, then by
artifact path, then by line number.

`--format=json` SHALL print a single JSON object carrying the resolved contract, the contract version,
the change id and path, the findings array, the notes array, and a per-severity summary.
`--format=text` SHALL print one line per finding, then one line per note, followed by a one-line
summary.

#### Scenario: A multi-line effort file is flagged

- **WHEN** the linter runs against a change whose `effort.md` holds `opus.high`, a blank line, and a
  justification paragraph
- **THEN** it emits one `EFFORT_FORMAT` finding at severity `high`

#### Scenario: A compliant change produces no findings

- **WHEN** the linter runs against a change with a `tldr.md` within its soft budget, a one-line `effort.md`, no history
  sections, no duplicated section ownership, concise covered tasks, and every artifact within budget
- **THEN** it emits no findings and exits `0`

#### Scenario: A missing tldr is one low advisory

- **WHEN** an otherwise compliant compact change has no `tldr.md` in any letter case
- **THEN** the linter emits exactly one finding, a low `TLDR_MISSING`, and an uppercase `TLDR.md` would have emitted none

#### Scenario: An over-budget tldr is a soft overrun

- **WHEN** `tldr.md` exceeds its soft budget with no `budget-exception` marker
- **THEN** a low `BUDGET_OVERRUN` finding names `tldr.md`

#### Scenario: A requirement is covered by its capability directory name

- **WHEN** a `### Requirement:` lives in `specs/review-cycle-tally/spec.md` and a task line reads
  "wire the review-cycle-tally writer", sharing fewer than two distinctive tokens with the heading
- **THEN** the requirement counts as covered, because a task line contains the requirement's
  capability directory name, and no `REQUIREMENT_UNCOVERED` finding is emitted

#### Scenario: An amendment section is flagged wherever it appears

- **WHEN** any artifact in the change contains a heading reading `## Amendment` or a bold lead-in
  reading `**Correction**`
- **THEN** it emits a `HISTORY_SECTION` finding naming that artifact and line, whose message states
  that a historical statement a documented migration or backward-compatibility behavior depends on is
  permitted by the contract, so the match is a signal to check rather than a proven violation

### Requirement: The linter is gated on the contract version

The linter SHALL determine which contract a change was created under by reading `.openspec.yaml` in
the change directory. A `schema` value of `ptp-compact` SHALL select the compact contract.

An absent `.openspec.yaml`, or one recording `schema: spec-driven`, SHALL mark the change **legacy**:
the linter SHALL emit no findings, SHALL report that it skipped the change and why, and SHALL exit
`0`. This SHALL be the default, so that running the linter over the existing archive cannot report a
legacy change's `TLDR.md`, multi-line `effort.md`, or mandatory `design.md` as defects.

Any **other** schema name SHALL be neither compact nor legacy: the linter SHALL exit `2` naming the
unsupported schema. A future breaking revision of this contract takes a new schema name, so treating
an unrecognized name as legacy would silently skip a compact-contract change, and treating it as
`ptp-compact` would apply the wrong version's rules.

`--assume-contract=ptp-compact` SHALL override the gate in either non-compact case and lint the change
as compact, recording in its output that the contract was assumed rather than read.

The reported contract version SHALL be `schemas/ptp-compact/schema.yaml`'s `version`, now `2`.

#### Scenario: An unrecognized contract is refused rather than skipped

- **WHEN** the linter runs against a change whose `.openspec.yaml` records `schema: ptp-compact-v2`
- **THEN** it exits `2` naming that schema as unsupported, emits no findings, and does not report the
  change as legacy

#### Scenario: A legacy change is skipped, not flagged

- **WHEN** the linter runs against an archived change that has no `.openspec.yaml` and carries a
  `TLDR.md` and a multi-line `effort.md`
- **THEN** it emits no findings, reports the change as skipped under the legacy contract, and exits `0`

#### Scenario: The gate can be overridden explicitly

- **WHEN** the linter runs against that same change with `--assume-contract=ptp-compact`
- **THEN** it lints it under the compact contract, emits the `EFFORT_FORMAT` finding and no
  `TLDR_MISSING` finding, and records that the contract was assumed

#### Scenario: The reported version follows the schema

- **WHEN** the linter lints a compact change with `--format=json`
- **THEN** its `contractVersion` is `2`
