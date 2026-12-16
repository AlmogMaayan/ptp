# telemetry — spec delta for 0044_08_telemetry-report-leaf

## ADDED Requirements

### Requirement: The report methodology lives in a dedicated skill reached by two front doors

The `/ptp:telemetry report` methodology SHALL live in a dedicated skill at
`skills/ptp-telemetry-report/SKILL.md` rather than inside the `ptp-telemetry` skill — "the report
methodology" meaning every region the telemetry substrate classifies as `class=leaf owner=report`,
and no region it classifies as `substrate` — and SHALL be
reachable through exactly two front doors: a standalone command `commands/telemetry-report.md`
exposing `/ptp:telemetry-report`, and the existing `report` arm of `commands/telemetry.md`. Both
SHALL invoke the same skill, and `/ptp:telemetry report` SHALL NOT be removed or deprecated.

Neither front door SHALL parse the argument. Each SHALL pass the invocation's argument through to the
skill exactly as the user typed it — not stripping, reordering, expanding, or validating any token.
For `commands/telemetry-report.md` that is the whole argument; for the router that is everything
following the `report` subcommand token, the router consuming that token being subcommand dispatch
rather than argument parsing —
so that the literal `write` keyword is recognised and removed in exactly one place, inside the skill,
before the remaining argument reaches `skills/ptp-change-selector/SKILL.md`. Duplicating the strip
into a front door would create two places for it to be got wrong in opposite directions: a mis-parse
one way loses the report, and the other way writes a file the user did not ask for.

Both front doors SHALL therefore be behaviourally identical, and that identity SHALL be structural —
a consequence of both being thin wrappers over one skill — rather than an assertion maintained by
keeping two descriptions in agreement.

Because `/ptp:telemetry-report` invoked directly no longer sits under `/ptp:telemetry`'s blanket
statement, `commands/telemetry-report.md` SHALL state its own exemptions: no branch guard, no
`openspec validate`, no git write, no `ptp-run-at-model`, and no telemetry auto-start preamble.

Being a consumer rather than a leaf, `commands/telemetry-report.md` SHALL state only wrapper-scoped
rules — its posture, its `write` handling, its exemptions, and its identity with the router arm — and
SHALL NOT restate any substrate-owned rule, including the never-conflate-work-with-elapsed rule, the
no-field-derived-by-subtraction rule, and the footer obligation. It points at the report skill, which
cites their anchors.

`report` SHALL remain the only `/ptp:telemetry` subcommand that resolves a change selector, and this
change SHALL introduce no selector grammar. `skills/ptp-change-selector/SKILL.md`'s existing
description of `telemetry report` as a set-capable consumer remains true and SHALL NOT be edited; the
only change to that file SHALL be the skill name inside the anchor citation whose target this change
moves.

#### Scenario: Both front doors run the same methodology

- **WHEN** `/ptp:telemetry report write epic:0032` and `/ptp:telemetry-report write epic:0032` are
  each invoked
- **THEN** both invoke `skills/ptp-telemetry-report/SKILL.md` with the same argument string —
  `write epic:0032`, the router having consumed only its `report` subcommand token — and produce the
  same report and the same single `report.md` for the resolved epic

#### Scenario: Neither front door parses the write keyword

- **WHEN** `commands/telemetry.md`'s `report` arm and `commands/telemetry-report.md` are read
- **THEN** each passes its argument through verbatim, neither recognises or removes `write`, and the
  strip is stated to happen inside the skill before the selector sees the argument

#### Scenario: The standalone command states its own exemptions

- **WHEN** `commands/telemetry-report.md` is read
- **THEN** it states that it runs no branch guard, no `openspec validate`, no git write, and no
  auto-start preamble, and that it does not use `ptp-run-at-model`

#### Scenario: The router keeps its report subcommand

- **WHEN** `/ptp:telemetry report` is invoked after the split
- **THEN** it dispatches to the report skill exactly as before, and is neither removed nor reported
  as unsupported nor announced as deprecated

### Requirement: The split preserves every report invariant and changes no behaviour

Moving the report methodology out of `skills/ptp-telemetry/SKILL.md` SHALL change no rule, figure,
threshold, ordering, or verdict string. The moved material SHALL be preserved word for word except
for an exhaustively enumerated set of mechanical edits: retargeting of references to material that
stayed behind or moved elsewhere, citation of a substrate rule in place of a restatement of it,
rebinding of scope words such as "this skill", and the addition of a parent heading for each set of
moved subsections whose pre-split parent is substrate content that stays. No section or subsection
SHALL be renumbered, so cross-references **between** the moved sections SHALL be preserved
byte-identically.

Two further changes SHALL be permitted, and both SHALL be recorded in the change's tasks so that a
reviewer diffing against the pre-split text reads them as deliberate rather than as transcription
slips:

1. The new command `commands/telemetry-report.md` SHALL be added to each enumeration of the surfaces
   on which `report` may not be called "read-only". The moved material states that enumeration at two
   sites, and **both** SHALL gain the one surface, so that neither tells a reader the prohibition
   fails to bind the command this change creates. This adds a surface to an existing rule and SHALL
   NOT be treated as changing the rule.
2. The pre-existing mis-citation in the opening of the moved selector section — which attributes the
   bounded retention deletion to the section holding the headline numbers rather than to the
   retention section — SHALL be corrected to point at the retention section, rather than
   transcribed uncorrected into a new file.

Any change to the moved prose outside the enumerated mechanical edits and these two recorded
exceptions SHALL be a defect.

Retargeting a reference SHALL NOT be treated as a methodology change. Where the data-quality footer's
Codex line asks whether the installed telemetry skill carries a Codex telemetry contract, the
predicate, the two independent inputs, every row of the verdict table, and every verdict string SHALL
be unchanged; only the file the question names SHALL be updated.

In particular, the following SHALL survive the move unaltered: `concurrency_factor` never phrased as
a count of agents and stated undefined rather than printed; the one-authoritative-set input rule with
the unattributed span store reaching the footer count and nothing else; the nested-chain diagnostic
with its identity rule and its row order; the `(unclassified)` row never merged into `other`; `N` = 10
stated in the
output for all three top-N lists together with their tie-break rules; the derived per-iteration
review view with both figures separately labelled; the five footer items; the `report.md`-only-on-
`write` rule and the two empty cases; and the two-condition retention candidate rule.

The cross-subcommand invariants the report layer hosts today — the banned `wall − Σllm − Σtool`
subtraction and its non-disjointness rationale, aggregate work time grouped by `span_kind` so no row
is counted under two kinds, elapsed wall time as a union of two interval sets that is never a sum and
never described as a critical path, and the footer obligation — SHALL survive unaltered **in the
substrate**, not in the report skill, as the next requirement states.

#### Scenario: No report figure or rule changes

- **WHEN** the report methodology is compared before and after the split
- **THEN** every formula, threshold, ordering rule, tie-break, and verdict string is identical, and a
  user's report output is unchanged

#### Scenario: A reference retarget is not a methodology change

- **WHEN** the footer's Codex configuration-state input is inspected after the split
- **THEN** it names the substrate skill, and its predicate, its two independent inputs, and all seven
  rows of its verdict table are unchanged

#### Scenario: The banned subtraction is cited, not copied

- **WHEN** the moved methodology is read
- **THEN** wherever it relied on the rule that no output field is derived by subtracting component
  sums from wall time, it cites the substrate's banned-subtraction anchor and restates none of the
  rule, and the rule itself is still stated in full in the substrate skill

### Requirement: The substrate's cross-subcommand invariants stay in the substrate and are cited by anchor

The regions the telemetry substrate classifies as `substrate` SHALL NOT be moved, copied, restated, or
reworded by this change, even where they sit inside a section whose remaining subsections move. This
SHALL cover, specifically: the banned-subtraction invariant, both never-conflated headline-figure
subsections, and the section-level data-quality-footer obligation — all four of which `analyze`
inherits, which is why they are substrate.

The section that holds those three subsections SHALL be retained in `skills/ptp-telemetry/SKILL.md`
as a substrate stub — its heading and number unchanged, its classification sentinel set to
`substrate`, those subsections kept verbatim beneath it, and a single added line naming the skill its
leaf subsections moved to. The section that **is** the footer obligation SHALL simply keep its
heading and obligation and lose only its leaf subsections.

Every reference the report skill makes to substrate material SHALL name the substrate anchor id
rather than a section number or a section title, per the substrate's leaf reference contract. Where a
cited substrate subsection carries no anchor — because the substrate change had no citer for it at the
time and this change is that citer — this change SHALL add the anchor and its registry row rather than
inventing a citation form the contract does not define. Such additions SHALL be a sentinel and a
registry row only, adding no prose, and SHALL be idempotent by id, so that a sibling change adding the
same anchor concurrently yields one sentinel rather than two. The report skill SHALL open with a
*Substrate dependencies* list naming every substrate anchor it cites.

The report skill SHALL carry its own anchor registry in the same bijection-with-sentinels discipline,
covering both the anchors that travelled and the anchors of any parent heading this change introduces.

This change SHALL NOT edit the substrate skill's `## Hard rules`. That section lies outside the
substrate/leaf partition and is reserved for the change that reconciles the documentation surfaces
once; nine leaf extractions each excising their own bullets would be a per-change re-partitioning of
one section and a collision between all of them. The report skill SHALL state its own hard rules —
covering its own leaf-owned material only, and citing rather than restating every substrate-owned
rule — and the substrate's tail SHALL be left as it is until that reconciliation.

Every anchor id the substrate assigned to a `class=leaf owner=report` region SHALL travel unchanged
into `skills/ptp-telemetry-report/SKILL.md` — except the anchor on the section retained as a substrate
stub, whose subject is the substrate subsections that stay: that id SHALL remain on the retained
heading and SHALL be reclassified `substrate`, because moving it would point every citer at a section
that no longer holds its subject.

Because an anchor is a sentinel-backed handle rather than a spelling, a citation naming the substrate
skill SHALL NOT be left pointing at an id whose sentinel has moved. Every external citation of a
travelling anchor SHALL therefore be corrected to name `ptp-telemetry-report`, changing the skill name
and nothing else — not the anchor id, not the surrounding sentence, and not any section number in the
citing file. Each retained heading SHALL additionally name the anchor ids it gave up, as a reading aid
for anyone arriving with one.

Every heading vacated to a redirect stub SHALL keep a classification sentinel of its own, classified
`substrate`, since a stub's body is a pointer rather than subcommand methodology — leaving it
unsentinelled would both breach the substrate's every-section-anchored rule and, under the begin-only
region rule, silently fold the stub into the preceding section's region. The substrate's anchor
registry SHALL be updated in the same change, so that its bijection with the sentinels continues to
hold: rows for departed ids removed, rows for the new stub ids added, and the reclassified id's row
corrected. The report skill SHALL carry its own registry over the anchors it now holds.

#### Scenario: A substrate invariant is not carried off with the leaf

- **WHEN** `skills/ptp-telemetry/SKILL.md` and `skills/ptp-telemetry-report/SKILL.md` are read after
  the split
- **THEN** the banned-subtraction block and both headline-figure subsections appear in the substrate
  skill, byte-identical to before, and appear nowhere in the report skill

#### Scenario: A leaf parent holding substrate subsections is retained

- **WHEN** the section that held both the headline figures and the report-owned derived figures is
  read after the split
- **THEN** its heading and number are unchanged, it carries a `substrate` classification, it still
  holds the three substrate subsections verbatim, and it names the skill its leaf subsections moved to

#### Scenario: A report-owned anchor id survives the move

- **WHEN** a file outside the two telemetry skills cites a report-owned region by its anchor id
- **THEN** that anchor id is present, unchanged, in `skills/ptp-telemetry-report/SKILL.md`, and the
  citing sentence names that skill rather than the substrate skill

#### Scenario: A vacated heading is still classified and still registered

- **WHEN** the substrate skill's classification sentinels and anchor registry are compared after the
  split
- **THEN** every vacated heading carries a `substrate` sentinel of its own, no heading in the numbered
  body is left to be absorbed by the preceding section's region, and the registry is in exact
  bijection with the sentinels

#### Scenario: The analysis engine is cited by anchor while it is still in the substrate

- **WHEN** the report skill refers to the analysis-engine methodology
- **THEN** it names the substrate skill and that section's anchor id, not a skill that a sibling
  change has yet to create

### Requirement: Pre-split section references remain resolvable after the split

Removing the report methodology from `skills/ptp-telemetry/SKILL.md` SHALL NOT break the references
that cite it by section number from the analysis-engine material, from the skill's hard rules, from
this specification, or from the two bundled executables whose normative header comments this epic
never edits. The six section headings SHALL remain in place, each carrying a
pointer to the new skill.

The new skill SHALL **preserve the section and subsection numbering** of everything it takes, as the
substrate's frozen-numbering rule requires, so that a pre-split reference resolves to the same content
under the same number and no mapping has to be applied by any reader or transcribed into any file.
Each of its section headings SHALL note that the section came from `ptp-telemetry`.

No section of `skills/ptp-telemetry/SKILL.md` SHALL be renumbered by this change, so that references
to the sections that stayed behind continue to resolve and so that concurrently applied sibling
changes do not contend over numbering.

Every reference the new skill makes to material outside itself SHALL name the owning skill plus that
material's anchor id, never a section number and never a bare section title,
because the sections it cites are being re-homed by other
changes and a transcribed number would become a stale reference that still looks resolvable. The one
exemption SHALL be citations of `skills/ptp-change-selector/SKILL.md`, whose numbers SHALL be
preserved exactly as written: nothing in this change edits that file's numbering, so retargeting it by
title would discard a working reference for no benefit.

#### Scenario: A pre-split subsection reference still resolves

- **WHEN** a reader, or an unedited bundled executable's header comment, follows a reference to §17.4
  of `skills/ptp-telemetry/SKILL.md`
- **THEN** the retained §17 heading names the report skill, and §17.4 in that skill is the same
  subsection under the same number, so the reference resolves with no edit to the referring site

#### Scenario: Nothing is renumbered in the substrate skill

- **WHEN** `skills/ptp-telemetry/SKILL.md` is read after the split
- **THEN** the Codex-telemetry and analysis-engine sections carry the same section numbers they
  carried before it

#### Scenario: The new skill carries no stale outbound section numbers

- **WHEN** the new skill's references to material outside itself are inspected
- **THEN** each names an owning skill plus an anchor id rather than a section number or a bare
  title — and the only
  section numbers in the file are its own and the preserved
  `skills/ptp-change-selector/SKILL.md` citations

### Requirement: The report footer instantiates the shared footer obligation rather than duplicating it

The report's mandatory data-quality footer SHALL be expressed as an instantiation of the telemetry
substrate's footer obligation: the shared rule that a rendering subcommand's footer is mandatory and
never suppressed, together with its rationale, SHALL be stated once in the substrate skill — in the
substrate-classified section that holds it, which does not move — and SHALL
be **cited by its anchor id** from the report skill rather than restated there.

The mandatory-and-never-suppressed rule SHALL NOT be re-asserted in the report skill in narrower
wording; only its **application** is report-specific — the enumeration of the cases in which a reader
might expect the footer to be skipped and it is not, and the rule that every item appears in the
footer itself.

The report skill SHALL nevertheless carry, in full, the items that are specific to its own footer:
the store-wide unattributed span count with its "may be understated" wording that never asserts that
the figures are; the unclosed run count, whose exclusion is of the run and never of its spans; the
Codex line's two independent inputs and its complete verdict table; the wall-time sources, the
uncovered-run share, and the three graph-repair counts printed on every report that built the nested-
chain diagnostic — including as `0`, a count that vanishes when nil being indistinguishable from one
never taken — with the single exception that where the diagnostic is omitted for want of usable
parent links, the statement of omission replaces the three counts and says so; and the review-loop
overlap and likely-multiple-invocation flags.

Implementation SHALL gate on the substrate obligation, the substrate/leaf classification, and the
anchor registry all existing. If any is absent, the work SHALL stop
and report the missing dependency rather than proceeding by duplicating the rationale or inferring the
boundary, because two
correct-looking copies of one obligation are invisible in review and are exactly the outcome the
instantiation design exists to prevent.

#### Scenario: The obligation exists once and is cited

- **WHEN** the substrate skill and the report skill are read together
- **THEN** the footer obligation, its rationale, and its mandatory-and-never-suppressed wording appear
  only in the substrate, under the heading
  that held them before the split, and the report skill cites them by anchor id rather than restating
  them in narrower words

#### Scenario: The report-specific footer items are all present

- **WHEN** the report skill's footer section is read
- **THEN** it still enumerates the unattributed count, the unclosed run count, the Codex line, the
  wall-time sources with the uncovered share and the graph-repair counts, and the review-loop flags

#### Scenario: A missing obligation stops the work

- **WHEN** the report skill is authored before the substrate's footer obligation exists
- **THEN** the work stops and reports the missing dependency, and no copy of the obligation's
  rationale is written into the report skill

### Requirement: Retention pruning moves with report while its config key stays in the substrate

The retention pruning behaviour SHALL move to `skills/ptp-telemetry-report/SKILL.md`, keeping its
section number, and
`telemetry.retentionDays` — the key, its default of 30, and its forgiving layered reader — SHALL
remain resolved in the telemetry substrate's config-resolution section. The report skill SHALL use the
resolved value and cite its resolution **by anchor id**, and SHALL NOT reproduce the reader.

The calendar-date basis used to name raw files SHALL likewise remain stated once in the substrate,
and the pruner SHALL read it from there by reference even though the pruner and the file-naming rule
now live in different skills, so that the two can never disagree about what day it is.

The split SHALL add no second deletion point. Pruning SHALL still delete only files under the
reported epic's `raw/` that satisfy the existing two-condition candidate rule, SHALL still run only
during `report`, and SHALL still never be triggered by any ptp pipeline command. `report` SHALL
continue to be described as creating no file, modifying no existing file, and deleting only aged raw
files, and SHALL NOT be described as "read-only" in any file — including the new skill and the new
command — in any form, qualified or otherwise.

#### Scenario: The retention key is cited, not duplicated

- **WHEN** the report skill's retention section is read
- **THEN** it uses `telemetry.retentionDays` in the cutoff and cites the substrate's resolution of it,
  and the layered forgiving reader appears only in the substrate

#### Scenario: The pruner and the file writer share one calendar basis

- **WHEN** the pruner's cutoff computation is inspected after the split
- **THEN** it reads the substrate's calendar-date basis by reference rather than restating it

#### Scenario: The split adds no second deletion point

- **WHEN** every telemetry surface is inspected after the split
- **THEN** pruning happens during `report` and nowhere else, is confined to the reported epic's
  `raw/`, and no new command or skill deletes anything

#### Scenario: The forbidden adjective is not reintroduced by the new surfaces

- **WHEN** `skills/ptp-telemetry-report/SKILL.md` and `commands/telemetry-report.md` are read
- **THEN** each states the posture as "creates no file, modifies no existing file, and deletes only
  aged raw files", and neither describes `report` as read-only in any form
