# telemetry — spec delta for 0039_02_telemetry-analyze-subcommand

## ADDED Requirements

### Requirement: A seventh /ptp:telemetry subcommand named analyze exposes the analysis engine

`/ptp:telemetry` SHALL accept a seventh subcommand, `analyze`, which renders the de-nested
LLM-vs-tools work breakdown by running the bundled analysis engine
(`scripts/ptp-telemetry-analyze.js`, delivered by `0039_01_telemetry-analyze-engine`). The
subcommand SHALL be a dispatch entry only: it SHALL NOT restate the engine's methodology, its
arithmetic, its source selection, or its rendering, all of which live in
`skills/ptp-telemetry/SKILL.md`'s analyze section.

`commands/telemetry.md` SHALL name `analyze` in its frontmatter `description`, in its
`argument-hint`, in the framing prose that counts the accepted subcommands (which SHALL read
**seven**, not six), in the subcommand table, and — decisively — in the **Step-1 enumeration** of
accepted subcommands, so that an `analyze` invocation dispatches rather than reaching the existing
"report any other subcommand as unsupported without writing anything" path. No occurrence of the
word "six" describing the subcommand set SHALL remain.

The `export` parenthetical in the `argument-hint` — that `export` takes no flag and no argument —
SHALL be preserved verbatim rather than merged into a shared clause, because it restates a hard rule
of its own.

The command's terminal-state step SHALL include `analyze`'s rendered breakdown, stated so that it
names no written path, because `analyze` writes none.

#### Scenario: analyze dispatches instead of being refused

- **WHEN** a user runs `/ptp:telemetry analyze`
- **THEN** the subcommand is recognised and the analysis engine's rendered breakdown is reported,
  and the invocation does not reach the unsupported-subcommand path

#### Scenario: The command file counts seven subcommands consistently

- **WHEN** `commands/telemetry.md` is read
- **THEN** `analyze` appears in the frontmatter `description`, the `argument-hint`, the framing
  prose, the subcommand table, and the Step-1 enumeration, and no text describes the set as six

#### Scenario: The command delegates rather than restating the engine

- **WHEN** `commands/telemetry.md`'s `analyze` material is read
- **THEN** it names the subcommand, its posture, and its selector posture, and does not duplicate the
  engine's arithmetic rules, source-selection rules, wrapper-span-exclusion invariant, or output
  layout

### Requirement: analyze takes no selector and report remains the only selector-resolving subcommand

`/ptp:telemetry analyze` SHALL take **no selector of any kind**. Specifically:

- It SHALL introduce **no selector grammar** — no `epic:` form, no `story:` form, no bare change id,
  no new prefix, and no new reserved token. It reserves nothing and adds nothing to any grammar.
- It SHALL be **store-wide over the raw store, including `<telemetry.root>/_unattributed/`**.
- It MAY be narrowed by day or by session, and any such narrowing SHALL be expressed as **explicit
  non-selector flags** owned by the analysis engine — never as change-selector grammar. This change
  defines no such flag.
- It SHALL **NOT** be delegated to `skills/ptp-change-selector/SKILL.md`. Nothing from an `analyze`
  invocation SHALL reach that skill.

An argument to `analyze` that is not one of the engine's explicit non-selector flags SHALL be
reported as unsupported **without writing anything**, and SHALL NOT be resolved as a selector,
silently ignored, or guessed at.

Consequently `report` SHALL remain the **one and only** `/ptp:telemetry` subcommand that resolves a
change selector; `status`, `analyze`, `setup`, `start`, `stop`, and `export` take no selector at all.
`commands/telemetry.md`'s existing enumeration of no-selector subcommands SHALL be corrected to
include `analyze`, so the rule stays true.

`skills/ptp-change-selector/SKILL.md` SHALL NOT be edited by this change. Its §Role B statement that
the other `/ptp:telemetry` subcommands take no selector is quantified over the non-`report`
subcommands and stays true with a seventh non-selector subcommand; leaving it unedited is the
intended outcome, not an omission.

`analyze`'s inclusion of `_unattributed` records SHALL be scoped to `analyze` alone. The existing
rule that `report` reads `<telemetry.root>/_unattributed/spans.csv` for its footer count and admits
no record from it into any body figure SHALL be unchanged, and the documentation SHALL say so in the
same place it states the inclusion — because `analyze` produces one store-wide answer and therefore
neither invents an epic attribution nor counts the same row into several epics' reports, which is the
premise that exclusion rests on.

#### Scenario: A selector form is not accepted as a selector

- **WHEN** `/ptp:telemetry analyze epic:0032` runs
- **THEN** the argument is not resolved as a selector, nothing is handed to `ptp-change-selector`, and
  the invocation is reported as unsupported without writing anything

#### Scenario: analyze covers the unattributed store

- **WHEN** `/ptp:telemetry analyze` runs against a store whose only directory is
  `<telemetry.root>/_unattributed/`, holding rows with empty `epic`, `change_id`, `command`, `phase`,
  and `agent_role`
- **THEN** those rows are analyzed rather than excluded, and the run does not report an empty result

#### Scenario: report's unattributed exclusion is unchanged

- **WHEN** `/ptp:telemetry report` runs after this change
- **THEN** it still reads `_unattributed` for its footer count alone and admits no record from it into
  aggregate work time, elapsed wall time, `concurrency_factor`, a breakdown, or a top-N list

#### Scenario: The shared selector skill is untouched

- **WHEN** the change's diff is inspected
- **THEN** `skills/ptp-change-selector/SKILL.md` is unmodified, and the documentation states that
  leaving it unmodified is deliberate because its existing statement remains true

### Requirement: analyze is a subcommand rather than a report mode, for three recorded structural reasons

`skills/ptp-telemetry/SKILL.md` SHALL record why `analyze` is a separate subcommand rather than a
mode of `report`, naming three divergences that a mode could not carry without breaking `report`'s
own stated invariants:

1. **Inputs.** `analyze` reads the **raw** store, because its bash-by-command table needs
   `bash_command`, one of exactly three raw-only fields that deliberately has no `spans.csv` column,
   while the existing rule forbids `report` from ever reading `raw/` — a rule rather than a
   preference, because pruning bounds `raw/` immediately while `spans.csv` catches up only at the
   next `export`, so a mixed reader would report a different past depending on when it ran.
2. **Blast radius.** `analyze` deletes nothing, while a **default** `report` prunes irreversibly —
   which is why `report` may never be called read-only, even qualified.
3. **Scope.** `analyze` is store-wide over the raw store including `_unattributed`,
   while `report` is per-epic and bars every `_unattributed` row from every body figure — so an
   epic-scoped analysis of a store whose rows are entirely `_unattributed` would return nothing.

The same section SHALL state that a shared **executable** core is **not available**, and why: `report`
has no executable implementation at all — its methodology is model-executed prose, and the bundled
`scripts/ptp-otel-sink.js` implements the receiver, `export`, `setup`, and the lifecycle but no
reporting. The sharing is therefore at the **invariant** level and SHALL be **by reference**:
`analyze` inherits the never-conflate-work-time-with-elapsed-time rule, the **banned**
wall-minus-components subtraction, and the **mandatory, never-suppressed** data-quality footer **by
citing them**, and SHALL restate none of them, so that a later correction to any of the three corrects
`analyze` with no second edit.

This change SHALL NOT alter `report`'s argument parsing, its output, or any of its invariants.

#### Scenario: The three divergences are recorded, not merely implied

- **WHEN** `skills/ptp-telemetry/SKILL.md`'s analyze section is read
- **THEN** it names the inputs divergence, the blast-radius divergence, and the scope divergence, each
  against the `report` invariant it would otherwise break

#### Scenario: Shared invariants are cited, never restated

- **WHEN** the analyze material in `skills/ptp-telemetry/SKILL.md` is read
- **THEN** the banned subtraction, the never-conflated figures, and the mandatory footer are inherited
  by citation, and none of their *content* is reproduced — no computation formula or span-kind
  grouping, no non-disjointness argument, no footer item list, no table — while **naming** the banned
  expression is permitted, because it identifies the invariant and the cited section puts that same
  identifier in its own heading

#### Scenario: report is unchanged

- **WHEN** the change's diff of `skills/ptp-telemetry/SKILL.md` is inspected
- **THEN** the report-methodology sections have no removed or reworded line, and the file's edits are
  additive — one appended subsection and appended hard-rules bullets, with no section renumbered

### Requirement: /ptp:telemetry analyze is distinguished from the unrelated /ptp:analyze command

The documentation SHALL state explicitly that `/ptp:telemetry analyze` and `/ptp:analyze` are
unrelated commands that collide only by name: `/ptp:analyze` is the read-only investigation command
that writes an analysis doc into a change folder and is specified by the **`analyze`** capability,
while `/ptp:telemetry analyze` renders a telemetry work breakdown, writes nothing, and is specified by
the **`telemetry`** capability. The statement SHALL appear in `commands/telemetry.md`, in
`skills/ptp-telemetry/SKILL.md`, and in `README.md`.

Every spec delta for this subcommand SHALL be filed against the **`telemetry`** capability. The
pre-existing `analyze` capability SHALL NOT be modified by this change, because its requirements
specify the investigation command and filing a telemetry-rendering requirement beside them would imply
a relationship that does not exist.

#### Scenario: The collision is stated rather than left to be discovered

- **WHEN** a reader encounters `/ptp:telemetry analyze` in the command file, the skill, or the README
- **THEN** the text states that it is not `/ptp:analyze`, and names the different front door, inputs,
  outputs, and capability

#### Scenario: The analyze capability is not touched

- **WHEN** the change's diff is inspected
- **THEN** `openspec/specs/analyze/spec.md` is unmodified and every requirement added by this change
  belongs to the `telemetry` or `plugin-docs` capability

## MODIFIED Requirements

### Requirement: analyze creates no file, modifies no existing file, and deletes nothing

`analyze` SHALL print its output to the session. It SHALL create no file, modify no existing file, and
**delete nothing** — it has no retention rule, no pruning step, and no `report.md` analogue. It SHALL
trigger no retention pass — `telemetry.retentionDays` pruning remains a property of `report` alone —
and SHALL write no `analyze.md` or any other file. It SHALL run no git command, no branch guard, and no
`openspec validate`.

This posture SHALL be documented as **stronger** than `report`'s. Because `analyze` deletes nothing, it
introduces **no second deletion point**, and the rule that pruning happens during `report` and nowhere
else SHALL remain true without exception.

Its posture SHALL be worded as **"creates no file, modifies no existing file, and deletes nothing"**,
reusing the first two clauses of `report`'s posture verbatim and diverging on exactly the third. The
divergence SHALL be stated as deliberate: `report`'s third clause is "deletes only aged raw files"
because a default `report` prunes irreversibly, while `analyze` performs no deletion of any kind. This
mirrors the existing convention by which `status`'s read-only posture and `report`'s posture are
deliberately worded differently because the two genuinely differ.

Because `analyze` genuinely deletes nothing, it MAY be described as read-only. The prohibition on that
word SHALL remain scoped to `report`, whose default invocation deletes data, and the contrast SHALL be
stated so the two postures are not homogenised in either direction by a later edit.

`analyze` SHALL NOT accept a `write` keyword and SHALL NOT have an `analyze.md` file-writing analogue.
That absence SHALL be recorded as a **deferral with its reason** rather than left as an omission:
`report`'s optional file path is keyed on the resolved epic, `analyze` resolves no epic, and every
candidate path would therefore be an invention — which the existing no-epic rule already forbids
inventing.

#### Scenario: Running analyze leaves the store byte-identical

- **WHEN** `analyze` runs against a populated store
- **THEN** no file under `<telemetry.root>` is created, modified, or deleted — including under any
  epic's `raw/` — and a recursive listing taken before and after the run is identical

#### Scenario: analyze introduces no second pruning point

- **WHEN** the retention rules are inspected after this change, including a case where
  `telemetry.retentionDays` is configured and aged raw files are present
- **THEN** pruning still happens only during `report`, and `analyze` — which reads `raw/` — prunes no
  file

#### Scenario: The posture wording contrasts with report's rather than copying it

- **WHEN** `analyze`'s posture is stated in `commands/telemetry.md`, in
  `skills/ptp-telemetry/SKILL.md`, or in `README.md`
- **THEN** it reads "creates no file, modifies no existing file, and deletes nothing", never "deletes
  only aged raw files", and the contrast with `report`'s third clause is stated as its purpose

#### Scenario: The write deferral is recorded with its reason

- **WHEN** a reader looks for an `analyze` equivalent of `report`'s `write` keyword
- **THEN** the documentation states that there is none, that it is deferred rather than forgotten, and
  that the reason is the absence of a resolved epic to key a path on
