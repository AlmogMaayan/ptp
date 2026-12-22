# review-tally-format Specification

## Purpose
TBD - created by archiving change 0059_02_review-tally-table-format. Update Purpose after archive.

## Requirements

### Requirement: The review-cycle tally table has exactly one normative owner

PTP SHALL carry the review-cycle tally table format as a single document at
`skills/ptp-review-loop/references/review-tally-table.md`, registered in the `## Section index` of
`skills/ptp-review-loop/SKILL.md` alongside the other operation-scoped references. That document SHALL
be the sole normative statement of the format's caption, columns, alignment, row set, totals row, and
edge renderings.

Every other surface that prints a tally SHALL cite that document by path and SHALL NOT restate any part
of the format. Where a printer disagrees with the owner, the owner SHALL win. The format SHALL NOT be
placed in a command file, because the `prompt-compaction` capability pins an ordinary command body to
`## Arguments`, `## Owner`, `## Report`.

#### Scenario: A printer cites the owner instead of restating it

- **WHEN** a surface that renders a review-cycle tally is inspected
- **THEN** it names `skills/ptp-review-loop/references/review-tally-table.md` as the format's authority
  and carries no second statement of the column set, the totals rule, or the edge renderings

### Requirement: The tally table has a fixed caption, column set, and alignment

The format SHALL specify a caption above the table naming the change id, or `prompt` for a `kind = prompt` run, and the producing run's
own terminal-state literal. The terminal-state literal SHALL be reproduced **verbatim** from the run
that produced it; the format SHALL define no terminal-state vocabulary and SHALL NOT
normalize, abbreviate, or substitute a synonym for the run's literal.

The table SHALL carry exactly eight columns, in this order: `Reviewer`, `Cycles`, `Found`, `Accepted`,
`Rejected`, `Below threshold`, `Fixed`, `Capped`. The `Reviewer` column SHALL be left-aligned and the
seven count columns right-aligned. They SHALL map one-to-one onto the
`reviewTally` fields `cycles`, `found`, `accepted`, `rejected`, `belowThreshold`, `fixed`, and `capped`.
The `reviewTally` field `droppedManual` SHALL NOT be given a column; the format SHALL record that its
absence is why `Found` may exceed `Accepted` plus `Rejected` plus `Below threshold`, and that the
reconciliation identity owned by the `review-cycle-tally` capability is checked against the tally
object rather than against this table's visible columns.

#### Scenario: A converged standalone run captions its own state

- **WHEN** a standalone review loop reaches `DONE` for change `0059_02_review-tally-table-format`
- **THEN** the caption names that change id and the literal `DONE`, and the table header carries the
  eight columns in the specified order with the seven count columns right-aligned

#### Scenario: A mode-skipped terminal state is not flattened

- **WHEN** a producing run's terminal state is `PHASE 1 DONE — CODEX SKIPPED (mode=off)`
- **THEN** the caption reproduces that literal verbatim rather than rendering it as a plain done state

#### Scenario: A run with no change id captions its kind

- **WHEN** a `kind = prompt` run, which has no change id, reaches `DONE` and its tally is rendered
- **THEN** the caption names `prompt` and the literal `DONE`

### Requirement: One row per reviewer in the run's configured reviewer set

The table SHALL carry one row for each reviewer in the **configured** reviewer set of the producing run
— the phases the run was configured to run — and SHALL carry no row for a reviewer outside that set.

A configured reviewer that never ran SHALL be rendered as a **skip row** and SHALL NOT be omitted: its
`Reviewer` cell SHALL name the reviewer together with the run's own stated reason for the skip, and each
of its seven count cells SHALL carry an em dash rather than a number.

#### Scenario: A mode-skipped Codex phase still occupies a row

- **WHEN** a two-phase run configured both `ptp` and `codex` phases and the Codex phase was skipped by
  `codex.mode`
- **THEN** the table carries a `ptp` row with counts and a `codex` skip row naming the skip reason, with
  an em dash in each of its seven count cells

#### Scenario: A standalone single-reviewer run carries no phantom row

- **WHEN** `/ptp:review-loop` runs, configuring the `ptp` phase alone
- **THEN** the table carries exactly one reviewer row and no `codex` row of any kind

### Requirement: An absent count renders as unknown and is never fabricated as zero

A count cell whose value cannot be sourced from the `reviewTally` SHALL carry the literal `unknown`.
The format SHALL NOT substitute `0`, blank, or any other numeral for an absent count, and SHALL apply
`unknown` **per cell**, so a partially populated tally renders the counts it has.

#### Scenario: A partially populated tally keeps its known counts

- **WHEN** a reviewer's tally carries `cycles` and `found` but no `capped` value
- **THEN** the `Cycles` and `Found` cells carry their numbers and the `Capped` cell carries `unknown`

### Requirement: The totals row is always rendered and never sums a non-numeric cell

The table SHALL carry a per-change totals row summing each count column. The sum SHALL include only
numeric cells; a skip row's em dash and an `unknown` cell SHALL contribute nothing and SHALL NOT be
coerced to `0`.

When any row in the table is a skip row or carries an `unknown` cell, the totals row's label SHALL read
`Total (partial)` rather than `Total`, so an incomplete sum is never read as complete. The totals row
SHALL be rendered even when the table carries a single reviewer row, so that a reader may rely on its
presence unconditionally.

#### Scenario: A skip row makes the total partial

- **WHEN** a table carries one reviewer row with counts and one skip row
- **THEN** the totals row equals the numeric row's counts and its label reads `Total (partial)`

#### Scenario: A single-reviewer table still carries totals

- **WHEN** a standalone loop renders its one reviewer row
- **THEN** a totals row is rendered beneath it

### Requirement: The empty case renders as None rather than a bare table

When the producing run's configured reviewer set is empty, the format SHALL render the caption followed
by the literal word `None` and SHALL render no table header, no rows, and no totals row.

#### Scenario: No configured reviewer produces None

- **WHEN** a run reaches a terminal state having configured no reviewer phase
- **THEN** its tally output is the caption line followed by the literal `None`, and no table header
  appears

### Requirement: The standalone review-loop commands print the tally at both terminal states

The shared review loop SHALL print the tally table, rendered per the owner document, as the **first**
item of both of its terminal reports — the `DONE` report and the `ITERATION CAP REACHED` report — for
every loop `kind`. This SHALL make `/ptp:review-loop`, `/ptp:review-plan-loop`,
`/ptp:codex-review-loop`, and `/ptp:codex-review-plan-loop` the format's
first consumers without editing any of those four command files.

The print SHALL be scoped to a run invoked with `deferMarker = false`. Under `deferMarker = true` the
loop SHALL return its tally to the calling orchestrator and SHALL NOT print the table itself, so the
`-full` orchestrators' aggregated print remains a later slice's to define.

#### Scenario: A capped standalone loop still prints its tally

- **WHEN** `/ptp:codex-review-plan-loop` reaches `ITERATION CAP REACHED`
- **THEN** the tally table is the first item of that terminal report, ahead of the open-findings section

#### Scenario: A deferred phase returns instead of printing

- **WHEN** the loop is invoked with `deferMarker = true` by a `-full` orchestrator
- **THEN** it returns its tally in its terminal outcome and prints no tally table of its own
