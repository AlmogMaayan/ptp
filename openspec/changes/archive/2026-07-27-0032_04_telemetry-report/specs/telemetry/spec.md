# telemetry Specification

## ADDED Requirements

### Requirement: Aggregate work time and elapsed wall time are never conflated

The report SHALL present aggregate work time and elapsed wall time as two separate figures, and
SHALL additionally present `concurrency_factor`, defined as aggregate work time divided by elapsed wall
time, with its plain-language reading.

That reading SHALL be stated as *how much counted work was in flight at once on average* — a factor of
2.4 means roughly 2.4 spans' worth of counted work overlapped on average. It SHALL NOT be stated as a
number of agents. The numerator sums LLM and tool spans that can overlap **within a single agent** — a
tool result streaming back during generation, or parallel tool calls from one agent — so a single-agent
workload can produce a factor well above one. Reporting the ratio as an agent count would be a
plausible-sounding, unsupported conclusion of exactly the kind this requirement exists to prevent.

Aggregate work time SHALL be the sum of LLM span durations plus the sum of tool span durations.

Wall time SHALL be **elapsed wall time**, defined as the total covered extent of the union of two
interval sets taken together: every in-scope span's `[start, start + duration_ms]` interval, **and** the
process window of **every** closed in-scope ledger run — not only the runs that happen to have no spans.
It SHALL be computed as a union of time intervals and never as a sum of durations.

Every closed run contributes unconditionally because a union cannot over-count: a run whose spans cover
its window adds nothing, while a run only partly covered by spans contributes exactly the uncovered
remainder. Making the contribution conditional on a run having *zero* spans would understate elapsed
time whenever instrumentation is partial — collection starting late, stopping early, or dropping spans
mid-run, all of which this change treats as expected rather than exceptional — and understating the
denominator inflates `concurrency_factor`. It also makes the coarse-Codex case fall out of the general
rule rather than needing one: under coarse attribution a scope routinely holds Claude spans *and*
`cli=codex` runs that will never have spans, and both are covered by the same union.

A run's window is legitimately elapsed time even where no span covers it: the process was alive. Only
unclosed runs are excluded, per the footer requirement below. An interval union is order-independent, is unaffected by
duplicate `span_id` values, cycles in `parent_span_id`, or partially missing parent links, and counts an
enclosing parent and its nested child once — so the figure is deterministic from the rows alone.

The report SHALL NOT present this figure as a critical path in the scheduling sense, and SHALL NOT claim
to compute one. The recorded rows carry containment (`parent_span_id`) but no dependency edges between
siblings, so nothing in the store distinguishes two siblings that ran in sequence because one *had* to
follow the other from two that merely happened to. Naming an interval union "critical path" would assert
a dependency structure the data does not contain — the same class of error as the banned subtraction.

A scope with ledger runs and no spans at all is simply the degenerate case of that same rule. The footer
SHALL name which sources contributed — span intervals, ledger run windows, or both — and SHALL report
how much of the union came from run windows no span covered, so a reader can tell a fully instrumented
scope from a partly coarse or partly dropped one.

The report SHALL additionally present, as a clearly secondary and clearly labelled diagnostic, the
longest chain of nested spans per trace, measured as that chain's interval union — omitting it, with the
omission stated, only when no usable `parent_span_id` values exist. It SHALL be computed
deterministically: an edge whose `parent_span_id` matches no in-scope `span_id` SHALL be
dropped, a duplicate `span_id` SHALL be resolved to its first occurrence by start time, and a cycle
SHALL be broken by dropping the edge that closes it — each of these SHALL be counted and reported in the
footer when it occurs. This chain SHALL NEVER be the denominator of `concurrency_factor`.

`concurrency_factor` SHALL be reported only when wall time is available and greater than zero; when
wall time is zero or unavailable, the report SHALL state that the factor is undefined rather than
printing a placeholder, a zero, or a division result.

The report SHALL read from `spans.csv` and `runs.ndjson` — the derived, already-attributed inputs — and
SHALL NOT read `raw/`. It SHALL additionally read `<telemetry.root>/_unattributed/spans.csv` **for the
footer's unattributed count only**: no record from that store SHALL contribute to aggregate work time,
elapsed wall time, `concurrency_factor`, any breakdown, or any top-N list. Those records resolved to no
run and therefore to no epic, so counting them in an epic's body figures would attribute to that epic
work that is not known to belong to it — and would count the same records into every epic's report.
Naming one
authoritative input set matters because pruning bounds `raw/` while `spans.csv` is only re-derived on
the next `export`, so the two intentionally diverge in between; a report that mixed them would report a
different history depending on when it ran.

The report SHALL NOT derive any output field by subtracting component sums from wall time. In
particular, an "other time" figure computed as wall time minus LLM time minus tool time SHALL NOT
appear anywhere, because parallel tool calls and concurrent agents make the component sums overlap, so
the remainder can be negative and carries no information. This prohibition SHALL be stated in the skill
as an invariant rather than left implicit.

#### Scenario: A nested child is not added to its enclosing parent

- **WHEN** a trace contains a parent span that fully encloses its child span
- **THEN** the union counts the enclosing interval once, and elapsed wall time does not exceed the union
  of the trace's actual span extents

#### Scenario: Malformed parent links do not change elapsed wall time

- **WHEN** the rows contain duplicate `span_id` values, a `parent_span_id` cycle, or parent links that
  match no in-scope span
- **THEN** elapsed wall time is unchanged, because it is a union of intervals that never consults the
  parent graph

#### Scenario: Unattributed records never enter an epic's figures

- **WHEN** `<telemetry.root>/_unattributed/spans.csv` contains records
- **THEN** they appear only in the footer's store-wide count, and no body figure, breakdown, or top-N
  list of any epic includes them

#### Scenario: A zero or unavailable wall time yields no concurrency factor

- **WHEN** wall time cannot be computed or resolves to zero
- **THEN** the report states that `concurrency_factor` is undefined rather than printing a number

#### Scenario: Ledger runs without spans still yield wall time

- **WHEN** the scope contains closed ledger runs but no spans
- **THEN** wall time is the union of those runs' process windows, the LLM and tool figures are reported
  as absent, and the footer names ledger run windows as the source of the figure

#### Scenario: A mixed scope includes span-less runs in wall time

- **WHEN** the scope contains Claude spans and also `cli=codex` ledger runs that have no spans
- **THEN** elapsed wall time covers both the span intervals and those runs' windows, and the footer names
  both sources — so Codex time is not silently excluded from the denominator of `concurrency_factor`

#### Scenario: A partly instrumented run contributes its uncovered remainder

- **WHEN** a closed ledger run has some spans but they cover only part of its process window
- **THEN** elapsed wall time includes the uncovered remainder of that window, and the footer reports how
  much of the total came from run windows no span covered

#### Scenario: Overlapping work produces a concurrency factor above one

- **WHEN** a fan-out produces overlapping spans whose durations sum to more than the elapsed wall time
- **THEN** aggregate work time exceeds elapsed wall time, `concurrency_factor` is greater than one, and
  no reported figure is negative

#### Scenario: No subtraction-derived field exists

- **WHEN** the report's output fields and the skill's methodology are inspected
- **THEN** no field is computed as wall time minus LLM time minus tool time, and the prohibition is
  stated explicitly

#### Scenario: Missing parent links do not degrade the headline figure

- **WHEN** `parent_span_id` values are absent or the trace forest is disconnected
- **THEN** elapsed wall time is unaffected, because it never depended on the parent graph, and only the
  secondary nested-chain diagnostic is omitted or reduced — with the omission stated

### Requirement: The report breaks time down by phase, role, span kind, and tool class

The report SHALL present a breakdown by phase, `agent_role`, and `span_kind`, and SHALL present a
`tool_class` breakdown within tool time so that repository-search time and build-and-test time are
directly readable as separate figures.

The report SHALL present top-N time sinks comprising the slowest individual spans, the slowest
`tool_class` by total time, and the costliest repeated identical tool call. `N` SHALL default to 10 for
each list, SHALL be stated in the report so a reader knows the list is truncated, and a list with fewer
than `N` entries SHALL simply be shorter.

The costliest-repeated list SHALL be keyed on `tool_name` together with the preserved command prefix.
Repetition SHALL be the **filter** — only keys occurring at least twice are eligible — and total time
(count × mean duration) SHALL be the **ranking**, so that expensive repetition outranks cheap
repetition. The list SHALL be labelled as costliest repeated calls rather than most-repeated calls,
because a raw-count ordering and a total-time ordering are different lists and naming it for the one it
does not use would misdescribe its output. The count SHALL be shown alongside the total so the
repetition itself stays visible.

The report SHALL present cost per review-loop iteration, reporting alongside the configured iteration
cap. Iterations SHALL be reconstructed from the ledger by grouping runs that share change id, `command`,
`phase`, and `agent_label`, ordering that group by run start time, and numbering the members in that
order, so iteration `n` is the `n`th such run rather than a value read from anywhere. The report SHALL
state that this is a derivation.

The ledger records no loop-invocation identifier, so nothing distinguishes two runs of the same loop
from one run of two separate loops over the same change. The report SHALL NOT invent a boundary — no
idle-gap heuristic, no session guess. Instead, when a group holds more runs than the currently
configured `review.maxIterations` allows, the report SHALL flag in the footer that the group **likely**
spans more than one loop invocation and that its per-iteration numbering is therefore approximate.

The flag SHALL be worded as likelihood, not proof: the cap read at report time is the *current*
configuration, the ledger records no cap in force when those runs happened, and the value may have been
lowered since — so a single valid invocation under a higher former cap can trip the comparison. Claiming
the excess *proves* a merge would be a confident conclusion the data does not support. Surfacing the
limit is still the honest handling; a fabricated split would produce unverifiable iteration boundaries.

Spans SHALL be assigned to an iteration through the ledger run they are already attributed to, never
re-joined by time. Runs whose windows overlap within one group SHALL be numbered by start time and
flagged in the footer, because overlapping runs in a sequential loop indicate a retry or a concurrent
invocation rather than successive iterations. Each iteration's cost SHALL be reported as **both** its
aggregate work time and its wall time, labelled as such, since a single unlabelled "cost" would
reintroduce exactly the conflation this change exists to prevent.

The two headline figures SHALL appear before any breakdown, so the concurrency framing is established
before a reader begins summing sub-tables.

#### Scenario: Repo search is separable from builds and tests

- **WHEN** the tool-time breakdown is read
- **THEN** time in `search` and time in `build_test` appear as separate figures

#### Scenario: Repeated identical calls are surfaced

- **WHEN** the same tool call with the same command prefix recurs across review-loop iterations
- **THEN** it appears in the costliest-repeated list, ranked by the product of its count and mean
  duration, with its count shown alongside

#### Scenario: A single expensive repeat outranks many cheap ones

- **WHEN** one call recurs twice for a large total and another recurs many times for a small total
- **THEN** the expensive one is ranked first, and the list's name describes cost rather than count

#### Scenario: Per-iteration review cost is reported

- **WHEN** a review loop has run several iterations
- **THEN** the report shows each iteration's aggregate work time and wall time separately, alongside the
  configured iteration cap

#### Scenario: More runs than the cap allows are flagged, not split

- **WHEN** a group holds more runs than the currently configured `review.maxIterations` permits
- **THEN** the footer flags that the group likely spans more than one loop invocation and that the
  numbering is approximate — stated as likelihood, because the cap may have changed since those runs —
  rather than inventing a boundary between them

### Requirement: Every report ends with a mandatory data-quality footer

Every report SHALL end with a data-quality footer that SHALL NOT be omitted or suppressed, stating the
unattributed span count, the unclosed run count, whether Codex data is present together with the reason
for its absence when it is not, which sources contributed to elapsed wall time and how much of it came
from run windows no span covered, any dropped edge / duplicate `span_id` / broken cycle encountered while
building the nested-chain diagnostic, and — for review-loop groups — any overlapping runs and any group
that likely spans more than one loop invocation. Every one of these items SHALL appear **in the footer**,
whether or not it is also mentioned in the section it came from, so a reader who reads only the footer
sees every caveat.

The unattributed span count SHALL be read from the store-wide `<telemetry.root>/_unattributed/` store and
SHALL be labelled as store-wide rather than presented as the reported epic's own, because a record that
resolved to no run has no epic to belong to. For the same reason the footer SHALL describe a large count
as evidence that the ledger join is broken **store-wide**, so this epic's figures **may** be understated
by an unknown amount — it SHALL NOT assert that they are, since no unattributed record is known to
belong to this epic.

The reason given for absent Codex data SHALL be derived from stated inputs rather than inferred from the
absence of `cli=codex` rows alone, which cannot by itself distinguish the possible causes. Two
independent inputs SHALL be consulted, and each SHALL be reported:

**Configuration state** — whether Codex span collection is configured at all. The stated input is
whether the installed `skills/ptp-telemetry/SKILL.md` carries a Codex telemetry contract, which
`0032_06_codex-telemetry` is what adds; its absence means that slice has not landed, and its presence in
the coarse ledger-only form means that slice landed but deliberately configures no Codex span
collection. The footer SHALL distinguish these two "no Codex spans are expected" states from each other
and from a configured-but-silent one.

**Ledger evidence** — whether the scope contains `cli=codex` runs. Slice 1 brackets every `codex exec`
shell-out with a ledger run, so this always answers "did Codex run here?" independently of whether any
span was collected.

The footer SHALL state the resolved combination:

| Configuration state | `cli=codex` ledger runs | Footer says |
|---|---|---|
| Codex span collection not configured (slice not landed) | none | Codex telemetry is not configured, and Codex did not run in this scope |
| Codex span collection not configured (slice not landed) | present | Codex telemetry is not configured; Codex ran, and its ledger wall time is reported |
| Configured as coarse ledger-only | none | Codex time is ledger wall time by design; Codex did not run in this scope |
| Configured as coarse ledger-only | present | Codex time is ledger wall time by design, and that wall time is reported — a steady state, not a gap |
| Configured for span collection, spans present | present | Codex data is present |
| Configured for span collection, no spans | present | Codex ran and emitted no telemetry; the degradation label published by `0032_06_codex-telemetry` is reused verbatim when it publishes one, and the ledger wall time is reported |
| Configured for span collection | none | Codex did not run in this scope — not a data-quality problem |

Whenever the scope contains `cli=codex` ledger runs, their ledger wall time SHALL be reported regardless
of which row above applies, so Codex time is never simply missing from the report.

Absence SHALL be reported the same way whether it is temporary or permanent: the footer SHALL state the
reason without implying that Codex rows are pending, so a store that will never contain a `cli=codex`
span is reported as a valid steady state rather than as a gap.

#### Scenario: Codex ran but emitted no spans while configured to

- **WHEN** Codex span collection is configured and the ledger contains `cli=codex` runs for the scope but
  no `cli=codex` spans exist
- **THEN** the footer says Codex ran without emitting telemetry and reports those runs' ledger wall time,
  rather than reporting Codex as simply absent

#### Scenario: Coarse Codex attribution is reported as intended, not as a failure

- **WHEN** Codex span collection is configured in the coarse ledger-only form and the ledger contains
  `cli=codex` runs for the scope
- **THEN** the footer says Codex time is ledger wall time by design and reports it, and does NOT describe
  the absence of spans as a failure to emit telemetry

#### Scenario: Codex simply did not run

- **WHEN** the ledger contains no `cli=codex` runs for the scope
- **THEN** the footer says Codex did not run in this scope and does not present that as a data-quality
  problem

#### Scenario: Not-configured and did-not-run are reported as two separate facts

- **WHEN** `0032_06_codex-telemetry` has not landed and the scope contains no `cli=codex` ledger runs
- **THEN** the footer states both that Codex telemetry is not configured and that Codex did not run,
  rather than collapsing them into one statement that leaves the other unknown

Unclosed runs SHALL be excluded from duration aggregates rather than treated as zero-duration, and
their count SHALL be reported.

The rationale SHALL be documented: a report that silently hides a broken join converts an absence of
data into wrong conclusions, which is worse than producing no report.

#### Scenario: A broken join is impossible to miss

- **WHEN** spans exist but no ledger runs do, so every span is unattributed
- **THEN** the report still renders what it can and the footer reports the full unattributed count from
  the store-wide `_unattributed/` store, labelled as store-wide

#### Scenario: Unclosed runs are excluded rather than zeroed

- **WHEN** the store contains runs with an open line and no close line
- **THEN** they are excluded from duration aggregates and their count appears in the footer

#### Scenario: Absent Codex data is explained

- **WHEN** the store contains no rows with `cli` equal to `codex`
- **THEN** the footer states that Codex data is absent and gives the reason, and every other figure
  remains valid

### Requirement: The report reuses the existing selector grammar and adds none

`/ptp:telemetry report` SHALL accept a selector argument and SHALL resolve it entirely through
`skills/ptp-change-selector/SKILL.md`'s existing resolution algorithm, supporting `epic:all`,
`epic:XXXX`, `epic:XXXX story:NN`, a bare change id, and an empty argument. It SHALL introduce no new
selector form, prefix, or grammar.

The resolved id SHALL be used wherever a path segment or identifier is required; the raw selector string
SHALL never be used as one. Under `epic:all`, each epic SHALL be reported separately and figures SHALL
NOT be summed across epics, because a cross-epic concurrency factor would average unrelated workloads.

#### Scenario: Every existing selector form is accepted

- **WHEN** the report is invoked with `epic:all`, with `epic:0032`, with `epic:0032 story:01`, with a
  bare change id, and with no argument
- **THEN** each resolves through the shared algorithm and no new grammar is introduced

#### Scenario: epic:all reports epics separately

- **WHEN** the report is invoked with `epic:all` across multiple epics
- **THEN** each epic is reported on its own and no figure is summed across epics

### Requirement: The report creates and modifies no file, and deletes only aged raw files

`/ptp:telemetry report` SHALL print its output to the session and SHALL create or modify no file, except
that when explicitly asked it SHALL write `<telemetry.root>/<epic>/report.md` and nothing else. It SHALL
run no git command, no branch guard, and no `openspec validate`.

The request to write SHALL be expressed by a literal `write` keyword in the invocation, recognised and
removed by the `report` subcommand **before** the remaining argument is handed to the selector. This
keeps the selector grammar itself untouched — the selector never sees the keyword — so the "no new
selector grammar" rule holds. A bare selector value SHALL never be interpreted as a request to write,
and `write` SHALL never be interpreted as a selector.

Retention pruning is the single exception to the create-or-modify-nothing posture: a default `report`
deletes aged files under the reported epic's `raw/` per the retention requirement below. Because that
deletion is irreversible, the command SHALL NOT be described as "read-only" anywhere — not in this
specification, not in the skill, and not in the README. Every statement of its posture SHALL take the
form "creates no file, modifies no existing file, and deletes only aged raw files". A default invocation
that permanently removes data is not read-only, and calling it read-only would be exactly the kind of
plausible-sounding wrong description this change exists to eliminate.

#### Scenario: The write keyword is not a selector

- **WHEN** `/ptp:telemetry report write epic:0032` runs
- **THEN** the keyword is stripped before resolution, `epic:0032` alone reaches the selector, and
  `report.md` is written for that epic

An empty store SHALL produce a statement that no telemetry exists for the resolved scope, rather than an
error or a table of zeros that could be mistaken for a measurement. When telemetry collection is
currently off but a store exists from earlier runs, the report SHALL read it and note that collection is
off, rather than refusing.

#### Scenario: Nothing is written by default

- **WHEN** `/ptp:telemetry report epic:0032` runs without a request to write
- **THEN** the output is printed, no file is created and no existing file's contents are modified, and
  the only filesystem effect is the deletion of aged raw files described by the retention requirement

#### Scenario: An empty store is stated, not zeroed

- **WHEN** the report runs against a scope with no telemetry data
- **THEN** it states that no telemetry exists rather than emitting a table of zeros

#### Scenario: The report works with collection turned off

- **WHEN** `telemetry.mode` is `off` but a store exists from earlier runs
- **THEN** the report reads the existing data and notes that collection is currently off

### Requirement: Retention prunes only the raw store and only during report

ptp SHALL resolve `telemetry.retentionDays`, defaulting to 30, with the same layered forgiving reader
posture as the other telemetry keys, falling back to the default on any value that is not a positive
integer — including a missing key, a non-integer, a zero, and a negative number — and never throwing or
STOPping. Zero is named explicitly because `/ptp:config` rejects it at write time, so the only way it
reaches the reader is a hand-edited file, and "prune everything" is the most destructive possible
misreading of an unwritable value.

Pruning SHALL delete only files under the reported epic's `<telemetry.root>/<epic>/raw/` whose date
precedes the retention window, and SHALL run only during `/ptp:telemetry report`. It SHALL never delete
`runs.ndjson`, `runs.csv`, or `spans.csv`, SHALL never delete anything under the store-wide
`<telemetry.root>/_unattributed/`, and SHALL never be triggered by any ptp pipeline command.

Because the deletion is irreversible and happens on a default invocation, the candidate rule SHALL be
stated exactly rather than left to "older than the window":

- A file SHALL be a candidate only if its name parses as the receiver's `YYYYMMDD.ndjson` form. A file
  whose name does not parse SHALL never be deleted, whatever its modification time — an unrecognised
  name means the pruner does not know what it is looking at, and deleting on a guess is the one outcome
  that cannot be undone.
- The cutoff date SHALL be computed as the current date minus `telemetry.retentionDays`, using the same
  calendar-date basis the receiver uses to name its files, so the pruner and the writer never disagree
  about what day it is. That basis SHALL be stated once in `skills/ptp-telemetry/SKILL.md` and both
  SHALL read it from there.
- A file SHALL be a candidate only if its parsed date is **strictly earlier** than the cutoff date, so
  the boundary day itself is retained. A retention of 30 therefore keeps 30 days of raw data plus
  today's, never 29.

Only with those rules does it follow — rather than merely being asserted — that the file the receiver
may currently be appending to is never a candidate: today's date is never strictly earlier than the
cutoff for any positive retention value. Because a subsequent `export` re-derives every `spans.csv`
globally from the raw store, the documentation SHALL state that the next `export` after a prune rewrites
`spans.csv` without the pruned rows — that is, that pruning removes that history from the CSV at the
next `export` rather than merely limiting how far back a rebuild can reach.

#### Scenario: Only aged raw files are pruned

- **WHEN** the report runs against a store containing raw files older and newer than the retention
  window
- **THEN** only the reported epic's older raw files are deleted, and `runs.ndjson`, `runs.csv`,
  `spans.csv`, the current day's raw file, and every file under `<telemetry.root>/_unattributed/` all
  survive

#### Scenario: The export consequence of pruning is stated

- **WHEN** the retention documentation is read
- **THEN** it states that the next `export` after a prune rewrites `spans.csv` without the pruned rows

#### Scenario: An unrecognised raw filename is never deleted

- **WHEN** the epic's `raw/` contains a file whose name does not parse as `YYYYMMDD.ndjson`
- **THEN** it survives pruning regardless of its age or modification time

#### Scenario: The boundary day is retained

- **WHEN** a raw file's date equals exactly the current date minus `telemetry.retentionDays`
- **THEN** it is retained, because only strictly earlier dates are candidates

#### Scenario: No pipeline command prunes

- **WHEN** any ptp pipeline command runs with telemetry on
- **THEN** no telemetry data is deleted

#### Scenario: A malformed retention value deletes nothing extra

- **WHEN** `telemetry.retentionDays` is non-integer, zero, or negative
- **THEN** the reader falls back to 30 days, pruning uses that window, nothing inside the window is
  deleted, and no ptp command STOPs
