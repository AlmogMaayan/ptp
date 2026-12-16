## ADDED Requirements

### Requirement: A standalone deterministic compactness linter exists and only reports

PTP SHALL ship a compactness linter at `scripts/ptp-compact-lint.js`: a dependency-free Node script
that reads one OpenSpec change directory and reports contract violations.

The linter SHALL be **deterministic** — the same change directory SHALL always produce the same
findings in the same order — and **reporting-only**: it SHALL create, modify, and delete no file, run
no git command, and truncate, rewrite, or reformat no artifact.

It SHALL accept `--change <change-id>` with an optional `--repo <root>` (default: the working
directory), resolving to `<repo>/openspec/changes/<change-id>`, or `--path <change-dir>` for a
directory given directly. It SHALL accept `--format=text` (default) and `--format=json`.

It SHALL exit `0` whenever it produced a report, whether or not findings were emitted, and SHALL exit
`2` only for a usage error, a missing or unreadable change directory, an unreadable artifact, or an
`.openspec.yaml` recording a schema name the linter does not support (see the contract-gate
requirement below). It
SHALL define no other exit code, so that a caller cannot mistake findings for failure.

The linter SHALL name `skills/ptp-artifact-contract/SKILL.md` as the normative owner of every rule it
implements, and SHALL be changed in the same change as that owner.

#### Scenario: Findings do not fail the run

- **WHEN** the linter is run against a change directory that violates several contract rules
- **THEN** it prints the findings and exits `0`, and no file in the change directory is modified

#### Scenario: A missing change directory is an error

- **WHEN** the linter is run with `--change` naming a directory that does not exist
- **THEN** it exits `2` with an error naming the resolved path, and emits no findings

#### Scenario: Output is stable across runs

- **WHEN** the linter is run twice against the same unchanged change directory with the same arguments
- **THEN** both runs emit byte-identical output

### Requirement: The linter implements a fixed nine-code finding vocabulary

The linter SHALL emit findings drawn from exactly these nine codes, each with the stated fixed
severity, and SHALL define no tenth code:

| Code | Severity | Detects |
|---|---|---|
| `TLDR_PRESENT` | high | a `TLDR.md` in the change directory |
| `EFFORT_FORMAT` | high | `effort.md` absent, or whose whole content — CRLF normalized to LF and at most one trailing LF stripped — fails `^(haiku\|sonnet\|opus)\.(low\|medium\|high\|xhigh)$`; the test is whole-file, so an empty file, a trailing blank line, and a justification paragraph all fail |
| `HISTORY_SECTION` | high | a history or amendment section — a heading or bold lead-in matching `Amendment`, `Correction`, `Previously`, `Earlier draft`, `Historical record`, `What changed`, `SUPERSEDED`, or `CORRECTED`. A heading match is a signal, not a verdict: the owner permits a historical statement that a documented migration or backward-compatibility behavior depends on, so every message SHALL say so |
| `REQUIREMENT_UNCOVERED` | high | a `### Requirement:` in `specs/**/spec.md` that no task line appears to implement |
| `DUPLICATE_OWNERSHIP` | medium | a section heading owned by one artifact appearing in another, such as `brainstorm.md`'s alternatives section reappearing in `proposal.md`. The pairs SHALL follow the contract owner's table, so a heading an artifact legitimately owns — implementation-level alternatives in `design.md` — SHALL NOT be reported |
| `TASK_RATIONALE_HEAVY` | medium | a checkbox whose text, continuation lines included and fenced code excluded, exceeds 60 words |
| `DESIGN_EMPTY` | low | a `design.md` that exists but carries no non-empty content under any heading naming a category the contract owner says `design.md` owns — decisions, implementation-level alternatives, invariants, interfaces, data flow, failure or migration behavior, or risks |
| `TASK_MANUAL_PHRASE` | low | a checkbox containing one of the `tasks-authoring` capability's published manual-task phrases |
| `BUDGET_OVERRUN` | low | an artifact over its contract word budget, or a `tasks.md` outside the 5–15 checkbox range |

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

- **WHEN** the linter runs against a change with no `TLDR.md`, a one-line `effort.md`, no history
  sections, no duplicated section ownership, concise covered tasks, and every artifact within budget
- **THEN** it emits no findings and exits `0`

#### Scenario: A requirement is covered by its capability directory name

- **WHEN** a `### Requirement:` lives in `specs/telemetry-export/spec.md` and a task line reads
  "wire the telemetry-export writer", sharing fewer than two distinctive tokens with the heading
- **THEN** the requirement counts as covered, because a task line contains the requirement's
  capability directory name, and no `REQUIREMENT_UNCOVERED` finding is emitted

#### Scenario: An amendment section is flagged wherever it appears

- **WHEN** any artifact in the change contains a heading reading `## Amendment` or a bold lead-in
  reading `**Correction**`
- **THEN** it emits a `HISTORY_SECTION` finding naming that artifact and line, whose message states
  that a historical statement a documented migration or backward-compatibility behavior depends on is
  permitted by the contract, so the match is a signal to check rather than a proven violation

### Requirement: Word counting is defined and a complexity exception is honored

The linter SHALL count an artifact's words by normalizing CRLF line endings to LF, removing fenced
code blocks and HTML comments, then counting whitespace-separated tokens in the remaining text. Word
budgets SHALL be exactly those the contract owner states, and the linter SHALL introduce no budget of
its own.

An artifact MAY declare an explicit complexity exception with the HTML comment
`<!-- budget-exception: <reason> -->` carrying a non-empty reason — the form the contract owner
defines for the written justification a budget overrun requires, which the linter reads rather than
invents. Such a marker SHALL suppress that
artifact's `BUDGET_OVERRUN` finding and SHALL instead record the artifact and the reason in the
report's separate `notes` collection, so the exception is visible rather than silent. A marker with an
empty reason SHALL NOT suppress the finding.

A note SHALL NOT be a finding: it SHALL carry no code and no severity and SHALL NOT count toward the
per-severity summary, so that each of the nine codes keeps exactly the one fixed severity the table
above assigns it.

#### Scenario: A justified overrun is reported as informational

- **WHEN** an artifact exceeds its budget and contains `<!-- budget-exception: exact wire protocol -->`
- **THEN** no `BUDGET_OVERRUN` finding is emitted for it, and a note naming that artifact and the
  reason appears in the report's `notes` collection instead, carrying no code and no severity

#### Scenario: Code fences do not count toward a budget

- **WHEN** an artifact's prose is within budget but its fenced code blocks would push the raw word
  count over
- **THEN** no `BUDGET_OVERRUN` finding is emitted, because fenced code is removed before counting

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
- **THEN** it lints it under the compact contract, emits the `TLDR_PRESENT` and `EFFORT_FORMAT`
  findings, and records that the contract was assumed

### Requirement: The manual-task check is a subordinate signal, not a competing rule

The linter's `TASK_MANUAL_PHRASE` check SHALL be a phrase signal only. Its phrase list SHALL carry
exactly the seven shapes the `tasks-authoring` capability publishes, as literal case-insensitive
substrings, and SHALL neither reword, split, drop, nor extend any of them. A checkbox matching several
substrings SHALL yield one finding.

The resulting signal SHALL be narrow and under-inclusive by design — the phrase
`manual or exploratory testing` will seldom appear verbatim — and the linter SHALL NOT compensate by
inventing variants, because the rule the signal hints at is the semantic executor test that
`tasks-authoring` owns and `manual-task-rubric` detects, and a wider substring list would present
itself as a competing rule. Its severity
SHALL be `low`.

Every `TASK_MANUAL_PHRASE` message SHALL state that the phrase match is a signal, that the actual rule
is the executor test owned by `tasks-authoring` and detected semantically by `manual-task-rubric`, and
that the absence of this finding is not evidence of compliance. The linter SHALL NOT restate, replace,
weaken, or duplicate either capability's rule, and SHALL NOT be presented as satisfying the
banned-manual-task check.

#### Scenario: A phrase match is reported as a signal

- **WHEN** a checkbox reads "manually verify the banner renders correctly"
- **THEN** the linter emits a `TASK_MANUAL_PHRASE` finding at severity `low` whose message names the
  executor test as the actual rule

#### Scenario: A clean linter run is not a compliance claim

- **WHEN** a checkbox reads "confirm with the design team before shipping", matching no published
  phrase
- **THEN** the linter emits no `TASK_MANUAL_PHRASE` finding for it, and its output does not assert that
  the change satisfies the banned-manual-task check

### Requirement: The linter is not wired into any command or workflow

The linter SHALL be introduced as a standalone script only. No command, skill, agent, workflow, or
review loop SHALL invoke it, reference it, or gate on its findings when it is introduced. Its
integration into planning and plan review SHALL be performed by a later slice.

#### Scenario: No caller exists

- **WHEN** `commands/`, `skills/`, `agents/`, and `workflows/` are searched for `ptp-compact-lint`
- **THEN** there are no matches, and the script is reachable only by being run directly
