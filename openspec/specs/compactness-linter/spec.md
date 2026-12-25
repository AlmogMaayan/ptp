# compactness-linter Specification

## Purpose
TBD - created by archiving change 0057_02_compact-artifact-contract-and-schema. Update Purpose after archive.

## Requirements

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

### Requirement: Word counting is defined and a complexity exception is honored

The linter SHALL count an artifact's words by normalizing CRLF line endings to LF, removing fenced
code blocks and HTML comments, then counting whitespace-separated tokens in the remaining text. Word
budgets SHALL be exactly those the contract owner states, and the linter SHALL introduce no budget of
its own.

An artifact under a **soft** budget MAY declare an explicit complexity exception with the HTML comment
`<!-- budget-exception: <reason> -->` carrying a non-empty reason — the form the contract owner
defines for the written justification a soft budget overrun requires, which the linter reads rather
than invents. Such a marker SHALL suppress that artifact's `BUDGET_OVERRUN` finding and SHALL instead
record the artifact and the reason in the report's separate `notes` collection, so the exception is
visible rather than silent. A marker with an empty reason SHALL NOT suppress the finding.

The marker SHALL have **no effect on `BUDGET_EXCEEDED`**. The contract owner makes a keyed budget an
acceptance criterion admitting no written justification, so the linter SHALL emit that finding
regardless of any marker present, and SHALL NOT record a note in its place.

A note SHALL NOT be a finding: it SHALL carry no code and no severity and SHALL NOT count toward the
per-severity summary, so that each of the eleven codes keeps exactly the one fixed severity the table
above assigns it.

#### Scenario: A justified soft overrun is reported as informational

- **WHEN** an artifact with a soft budget exceeds it and contains `<!-- budget-exception: exact wire protocol -->`
- **THEN** no `BUDGET_OVERRUN` finding is emitted for it, and a note naming that artifact and the
  reason appears in the report's `notes` collection instead, carrying no code and no severity

#### Scenario: A marker does not suppress a keyed budget finding

- **WHEN** a `design.md` exceeds the resolved `artifact.maxDesignWords` and carries
  `<!-- budget-exception: exact wire protocol -->`
- **THEN** a high `BUDGET_EXCEEDED` finding is still emitted for it and no note is recorded in its
  place

#### Scenario: Code fences do not count toward a budget

- **WHEN** an artifact's prose is within budget but its fenced code blocks would push the raw word
  count over
- **THEN** no budget finding is emitted, because fenced code is removed before counting

### Requirement: The linter resolves the artifact budgets from layered configuration

The linter SHALL resolve each of the six `artifact.*` budget keys through the layered configuration
contract owned by `ptp-workspace`, taking its layer list from that contract's published executable
half rather than constructing any configuration path of its own. Each key's default SHALL be the value
the contract owner's ownership table states.

Resolution SHALL be **forgiving**, matching every other ptp reader: a missing file, a missing key,
unparseable JSON, a non-object parent, or a value that is not a positive integer SHALL cause that
layer to be skipped for that key alone, leaving the prior layer's value and finally the default. It
SHALL never throw and never stop the report.

#### Scenario: A configured budget is honored

- **WHEN** the project config sets `artifact.maxDesignWords` to `500` and a change's `design.md` is
  620 words
- **THEN** a `BUDGET_EXCEEDED` finding is emitted naming the 500-word budget

#### Scenario: An invalid configured budget falls back

- **WHEN** a layer sets `artifact.maxDesignWords` to `"800"`, `0`, or `12.5`
- **THEN** that layer is ignored for that key, the prior valid layer or the default applies, and the
  report is produced normally

### Requirement: The linter budgets the spec deltas as a sum excluding MODIFIED blocks

The linter SHALL compute the spec-delta word count as the **sum** across every `specs/**/*.md` file in
the change, and SHALL exclude only the **verbatim reproduction** inside a `## MODIFIED Requirements`
block, the contract owner making reproduced text untradable against a word limit. Text a MODIFIED
block **adds** SHALL count like any other delta prose, or the block would be an unbudgeted channel of
exactly the kind the delta budget exists to close.

The verbatim test SHALL be line-level: a non-empty trimmed line inside a MODIFIED block is excluded
only where that same trimmed line occurs in the capability's **current**
`openspec/specs/<capability>/spec.md`. Where that spec is absent or unreadable — a new capability
among them — **nothing** SHALL be excluded, the conservative direction. Splitting a delta file on its
top-level `##` headings, and the line-level comparison, SHALL be this capability's own detection
heuristics and SHALL decide nothing else.

#### Scenario: Two small delta files exceed the summed budget together

- **WHEN** a change carries two delta files of 700 words each and `artifact.maxSpecDeltaWords` is 1200
- **THEN** one `BUDGET_EXCEEDED` finding is emitted against `specs/**/spec.md` naming the 1400-word
  total, rather than one finding per file

#### Scenario: A large MODIFIED block does not consume the budget

- **WHEN** a delta file's raw word count exceeds the budget but its `## MODIFIED Requirements` block
  reproduces the current spec's requirement verbatim and accounts for the excess
- **THEN** no `BUDGET_EXCEEDED` finding is emitted, the reproduced lines being excluded before counting

#### Scenario: New text inside a MODIFIED block still counts

- **WHEN** a `## MODIFIED Requirements` block reproduces an existing requirement and additionally adds
  1,500 words the current spec does not contain
- **THEN** those added words count toward the summed budget and a `BUDGET_EXCEEDED` finding is
  emitted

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

### Requirement: The linter accepts `--workspace` as an alias of its root argument

`scripts/ptp-compact-lint.js` SHALL accept `--workspace <path>` and `--workspace=<path>` as an alias
of its existing `--repo` argument, writing the same internal root that `--repo` writes and taking part
in the same `<root>/openspec/changes/<change-id>` resolution. The alias SHALL extend, and SHALL NOT
alter, the existing `--repo` behavior or its working-directory default: every existing invocation SHALL
continue to behave exactly as before.

When both `--repo` and `--workspace` appear in one invocation, the **last occurrence SHALL win** — the
parser's existing behavior for a repeated flag — and SHALL NOT be a usage error. `--path <change-dir>`
SHALL continue to name a change directory directly and SHALL remain unaffected by either root
argument. The script's usage line SHALL name `--workspace`.

The alias SHALL exist so that the flag name `--workspace` matches the root that every other ptp
caller passes, without one flag name carrying two meanings across ptp scripts. Renaming `--repo` here is explicitly SHALL NOT.

#### Scenario: The alias resolves the same change directory

- **WHEN** the linter is run with `--workspace <root> --change <id>`
- **THEN** it resolves `<root>/openspec/changes/<id>` exactly as `--repo <root> --change <id>` does, and
  produces the same report

#### Scenario: The existing flag is unchanged

- **WHEN** the linter is run with `--repo <root> --change <id>`, or with neither root argument
- **THEN** its behavior is identical to its behavior before this change, including the
  working-directory default

#### Scenario: The last root argument wins

- **WHEN** the linter is run with both `--repo a` and `--workspace b`, in that order
- **THEN** it resolves against `b`, exits with no usage error, and the reverse order resolves against
  `a`

### Requirement: PTP callers pass the resolved workspace root to the linter explicitly

Every ptp surface that invokes the compactness linter SHALL pass the resolved workspace root as
`--workspace <root>` rather than relying on the process working directory. This binds `commands/plan.md`,
`commands/review-plan.md`, `commands/codex-review-plan.md` and `ptp-review-loop`, which SHALL run it only through `scripts/ptp-check.js`.

The invocation SHALL NOT be wrapped in a working-directory change, because the script is named by a
path relative to the ptp checkout and a directory change would make that path unresolvable. The
linter's own `<root>/openspec/changes/<change-id>` join SHALL NOT change.

The linter SHALL remain reporting-only: passing the root SHALL alter no finding, no
exit code, and no output format.

#### Scenario: A caller supplies the root instead of relying on cwd

- **WHEN** `/ptp:plan`, `/ptp:review-plan`, or `/ptp:codex-review-plan` runs the compactness lint
- **THEN** the invocation carries `--workspace <resolved workspace root>` and is issued without a
  working-directory change

#### Scenario: Reporting behavior is unchanged

- **WHEN** the linter runs against a change directory reached through the supplied root
- **THEN** its findings, notes, exit code, and output format are exactly what they were when the same
  directory was reached through the working-directory default

#### Scenario: One call replaces two

- **WHEN** one of these surfaces needs the validation result and the lint report of a change
- **THEN** it runs `node scripts/ptp-check.js --workspace <resolved workspace root> --change <change-id>` once, and does not run `scripts/ptp-compact-lint.js` itself

### Requirement: The linter skips an epic container

The linter SHALL treat a change directory whose base name is an epic container id (story path exactly `00`, per `ptp-change-selector`) as skipped.  This SHALL hold for both `--change` and `--path`, and SHALL take precedence over `--assume-contract=ptp-compact`.

For a skipped container the linter SHALL emit no findings, SHALL report the contract as `container` with `skipped` set to true, and SHALL exit `0`.  The text form SHALL print one line saying the change is an epic container and was skipped.  No finding code SHALL be added.

#### Scenario: A container is skipped even when the contract is assumed

- **WHEN** the linter runs with `--change 0001_00_demo --assume-contract=ptp-compact --format=json`
- **THEN** it prints `contract` `container`, `skipped` true and an empty findings array, and exits `0`

#### Scenario: A container given by path is skipped

- **WHEN** the linter runs with `--path openspec/changes/0001_00_demo --format=json`
- **THEN** it reports the change as a skipped container and exits `0`

#### Scenario: A story folder is still linted

- **WHEN** the linter runs with `--change 0001_01_demo --assume-contract=ptp-compact --format=json`
- **THEN** it reports `contract` `ptp-compact` with `skipped` false

### Requirement: A check script validates, lints and sizes a change in one call

PTP SHALL ship `scripts/ptp-check.js`, called with `--workspace <root> --change <id>`.  It SHALL run `npx -y openspec validate <id> --strict` in a child process whose working directory is `<root>`, then lint the change, then print the size rows.

It SHALL write nothing in the workspace.  Neither a failed validation nor a linter error SHALL stop the later output.

#### Scenario: A valid change

- **WHEN** the script runs on a compact change that passes validation
- **THEN** it prints `validate: pass`, a `lint: high=<n> medium=<n> low=<n>` line, one line per finding and note, and the size rows

#### Scenario: An invalid change

- **WHEN** validation fails
- **THEN** it prints `validate: fail` and OpenSpec's error lines, and still prints the lint line and the size rows

#### Scenario: The linter skips a legacy change

- **WHEN** the linter skips the change as legacy
- **THEN** it prints `lint: skipped (legacy)` and still prints the size rows

#### Scenario: The linter cannot read the change

- **WHEN** the linter stops with an error, such as an unsupported schema name
- **THEN** it prints `lint: could not run (<reason>)`, and the validation result and the size rows are still printed

### Requirement: The check script's exit code reports only validation

A full run SHALL exit `0` when validation passed, `1` when it failed, and `2` when it could not run.  Validation counts as failed only when OpenSpec itself reports that the change has issues.

Lint findings, a linter error and sizes over budget SHALL NOT change the exit code.

A usage error or a missing change folder SHALL exit `2`, with a message on stderr and nothing on stdout.

#### Scenario: Findings and overruns on a valid change

- **WHEN** validation passes, the linter reports a high finding and a file is over its budget
- **THEN** the script exits `0`

#### Scenario: npx cannot start

- **WHEN** `npx` is not on the path
- **THEN** the script prints `validate: could not run (<reason>)` with the output it got, prints the lint line and the size rows, and exits `2`

### Requirement: The check script prints one size row per file

The script SHALL print one row for each of `brainstorm.md`, `proposal.md`, `design.md`, `tasks.md`, the summed spec deltas and `tldr.md` that exists.  A row SHALL hold the file, `<words>/<budget>`, and `<n> left` or `<n> over`.

Words and budgets SHALL come from the linter's own functions, never from a second copy.

#### Scenario: Extra details in a row

- **WHEN** the change has a `tasks.md`, spec deltas for two capabilities, a `brainstorm.md` and a `tldr.md`
- **THEN** the `tasks.md` row ends with the checkbox count and the longest checkbox against its limit, the specs row ends with one count per capability, and the `brainstorm.md` and `tldr.md` rows end with `soft`

#### Scenario: A row and a finding agree

- **WHEN** the linter reports `BUDGET_EXCEEDED` for the word count of a file
- **THEN** the row of that file shows the same word count and budget

#### Scenario: One unreadable file

- **WHEN** one of the files cannot be read
- **THEN** its row says `unreadable`, and every other row is printed

### Requirement: The check script has a sizes-only mode

With `--sizes-only` the script SHALL print only size rows, and SHALL start no process and lint nothing.  It SHALL accept `--change <id>` for a story folder or an epic container, or `--path <file>` for a general brainstorm, which is measured as a `brainstorm.md`.

It SHALL exit `0` when it printed at least one word count, and `2` otherwise.

#### Scenario: An epic container

- **WHEN** the script runs with `--sizes-only` on a container that holds a `brainstorm.md`
- **THEN** it prints that one row, marked `soft`, and exits `0`

#### Scenario: A general brainstorm file

- **WHEN** the script runs with `--sizes-only --path openspec/brainstorms/x-brainstorm.md`
- **THEN** it prints one row named `x-brainstorm.md` against the `brainstorm.md` budget and exits `0`

### Requirement: The linter can be loaded as a module

`scripts/ptp-compact-lint.js` SHALL run its command line only when it is started directly.  Loading it SHALL print nothing and leave the process running, and SHALL give access to its counting, budget and lint functions.

A linter function SHALL report an error to its caller and SHALL NOT end the process.  The linter's own command line SHALL keep its output, findings and exit codes.

#### Scenario: Another script loads the linter

- **WHEN** a script loads the linter and lints a change with an unsupported schema name
- **THEN** the script receives the error and keeps running

#### Scenario: The linter is started directly on the same change

- **WHEN** `node scripts/ptp-compact-lint.js` runs on that change
- **THEN** it prints the same message to stderr as before and exits `2`
