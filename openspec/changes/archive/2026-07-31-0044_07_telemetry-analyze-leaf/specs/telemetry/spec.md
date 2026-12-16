# Spec delta — telemetry (0044_07_telemetry-analyze-leaf)

## ADDED Requirements

### Requirement: The analyze methodology lives in its own skill and its own command

The `/ptp:telemetry analyze` methodology SHALL live in a dedicated skill at
`skills/ptp-telemetry-analyze/SKILL.md`, and SHALL have a dedicated command file at
`commands/telemetry-analyze.md`. `skills/ptp-telemetry/SKILL.md` SHALL NOT hold it.

**The relocation SHALL change no behaviour.** No figure, table, footer item, exit code, flag, or
refusal that `analyze` produced before the relocation SHALL differ after it, and
`scripts/ptp-telemetry-analyze.js` SHALL receive no change below its header comment block.

**The substrate SHALL keep a numbered forwarding stub.** `skills/ptp-telemetry/SKILL.md` SHALL retain
a section numbered **23** whose entire body is **a single pointer line**, per the substrate's own
redirect-stub rule: it SHALL name
`skills/ptp-telemetry-analyze/SKILL.md` as the owner, SHALL state that the relocated subsections keep
the numbers `§23.1`–`§23.10`, and SHALL restate **no** normative content — not the wrapper set, not
the nesting rule, not the arithmetic, not the footer items, and not the posture. It SHALL NOT expand
into commentary about which other sections of the substrate are unchanged, since a sibling slice
relocates several of them. The stub exists so
that every pre-existing `§23.x` citation — in that file's report-methodology sections, in its hard
rules, and in `scripts/ptp-telemetry-analyze.js` — continues to resolve.

**The relocated skill SHALL declare its section-citation convention**, and
`scripts/ptp-telemetry-analyze.js`'s header SHALL mirror it: `§23.x` denotes the analyze skill, and
every other `§N` denotes `skills/ptp-telemetry/SKILL.md`, which keeps a numbered forwarding stub
wherever a cited section has itself been relocated. The relocated text SHALL therefore need **no**
edit to its existing section references, and SHALL continue to inherit the never-conflate rule, the
**banned** wall-minus-components subtraction, and the **mandatory** data-quality footer by citation
into that substrate rather than by naming any sibling skill. Those three are classified **substrate**
and remain in `skills/ptp-telemetry/SKILL.md`, so those citations SHALL resolve there directly, with
no forwarding hop.

**The relocated skill SHALL discharge the substrate's leaf reference contract explicitly.** It SHALL
open with a *Substrate dependencies* list naming, in anchor form, **every** anchored section it
cites; the substrate's anchor id for the relocated section SHALL be carried into the new skill
unchanged rather than replaced by a new id, and the anchor sentinel above the forwarding stub SHALL
be left in place with its existing class and owner, the relocated section holding no substrate
subsection and therefore taking the plain-redirect-stub form.

The relocated body retains the bare-`§N` citation form inline, and the *Substrate dependencies* list
is where the anchor form is discharged — once per anchored target rather than at each of the ~90
citation sites — so that a substrate change can still find this dependent by grepping an anchor id
without the relocation ceasing to be verbatim. The sections this skill cites that carry **no**
registry anchor SHALL be stated to be private subsections of *sibling leaves*, cited by number under
the substrate's own closed third citation case and resolving through frozen numbering plus the owning
leaf's redirect stub. That absence SHALL be described as deliberate rather than as a registry gap,
and SHALL NOT be described as an open or blocking conflict: the substrate has made its criterion for
anchoring exhaustive in the leaf-to-substrate direction, so no substrate target this skill cites can
lack an anchor.

**Single-source SHALL be preserved, not diluted.** The wrapper set and the shell navigation-no-op set
SHALL each be stated in exactly **two** places — `skills/ptp-telemetry-analyze/SKILL.md` and
`scripts/ptp-telemetry-analyze.js` — and changing one SHALL remain changing the other in the same
change. Consequently the `analyze` hard-rules bullets SHALL move out of
`skills/ptp-telemetry/SKILL.md` into the relocated skill, because a bullet restating the wrapper set
in a different file from its definition would be a second source; that file SHALL retain at most a
pointer bullet that names the rules and restates none of them.

**The two front doors SHALL be one subcommand.** `commands/telemetry-analyze.md` SHALL be a dispatch
entry that invokes the relocated skill, restating none of the engine's methodology, arithmetic,
source selection, or rendering. **Naming is not restating**, on the same line the existing
delegation requirement already draws for `commands/telemetry.md`: a frontmatter `description` and
prose MAY name what the subcommand renders, its posture, and its selector posture, and MAY name the
topics the skill owns; they SHALL NOT reproduce an arithmetic rule, a source-selection rule, the
wrapper-exclusion invariant, a nesting-method rule, a footer item list, or an output layout.
**Output layout** means the outputs' order, columns, headings, and formatting; a bare enumeration of
what the subcommand renders — as `commands/telemetry.md`'s existing `analyze` `description` and table
row already carry, unchanged by this change — is naming, and is permitted in both command files. It
SHALL NOT be described or counted as an eighth `/ptp:telemetry`
subcommand, and `commands/telemetry.md` SHALL continue to describe **seven**. `/ptp:telemetry analyze`
SHALL continue to dispatch — its router arm SHALL be rewired to invoke the relocated skill rather than
removed — and both doors SHALL apply the same posture, the same no-selector rule, and the same
unsupported-argument refusal.

Those three are **defined** in the skill, which is the only place their conditions and consequences
are worked out. Both command files SHALL nevertheless **state** them, as the existing posture and
disambiguation requirements already oblige `commands/telemetry.md` to: a front door that omitted the
write posture, the no-selector rule, or the `/ptp:analyze` disambiguation would fail those
requirements. What the command files SHALL NOT do is re-specify the **engine** — its arithmetic,
source selection, wrapper exclusion, nesting resolution, or output layout — or state a variant of the
three that differs from the skill's.

This relocation SHALL edit neither `README.md`, nor `.claude-plugin/plugin.json`, nor
`.claude-plugin/marketplace.json`, nor `skills/ptp-change-selector/SKILL.md`. The new command is
auto-discovered from `commands/*.md`, so no manifest entry is required; the README continues to
document `/ptp:telemetry analyze`, which is unchanged in name and behaviour.

#### Scenario: The methodology is readable without the monolith

- **WHEN** `skills/ptp-telemetry-analyze/SKILL.md` is read on its own
- **THEN** it carries the engine's flag surface and exit codes, the raw-preferred source selection and
  its CSV degradation, the wrapper-exclusion invariant, the nesting-method resolution, the arithmetic
  with the banned form named, the six outputs, the mandatory footer, the posture, and the selector
  posture — and `skills/ptp-telemetry/SKILL.md` holds none of them

#### Scenario: Every prior section citation still resolves

- **WHEN** a `§23.x` citation in `scripts/ptp-telemetry-analyze.js` or in
  `skills/ptp-telemetry/SKILL.md` is followed
- **THEN** it reaches the correspondingly numbered subsection of
  `skills/ptp-telemetry-analyze/SKILL.md` — directly when the citing file declares the convention (as
  `scripts/ptp-telemetry-analyze.js`'s header does), and otherwise via **exactly one** redirect
  through `skills/ptp-telemetry/SKILL.md`'s numbered §23 forwarding stub — with no search required and
  no citation left dangling

#### Scenario: The leaf reference contract is discharged rather than assumed

- **WHEN** `skills/ptp-telemetry-analyze/SKILL.md` and the substrate's forwarding stub are read
- **THEN** the skill carries a *Substrate dependencies* list naming in anchor form every anchored
  section it cites, it names the substrate's existing anchor id for the relocated section rather than
  a new one, the anchor sentinel above the stub is unchanged, the stub's body is one line, and the
  retained bare-`§N` form is explained — the anchor form discharged once per target in that list, and
  the unanchored targets identified as sibling-leaf-owned subsections falling under the substrate's
  closed third citation case — not left implicit and not asserted as a self-granted exception

#### Scenario: The stub restates nothing

- **WHEN** `skills/ptp-telemetry/SKILL.md`'s section 23 is read
- **THEN** it names the owning skill and the retained numbering and contains no wrapper set, no
  nesting rule, no arithmetic, no footer item list, and no posture wording

#### Scenario: The wrapper set is still defined in exactly two places

- **WHEN** the repository's skills, commands, and scripts are searched for the wrapper set's
  `subagent_completed` span name and for the navigation-no-op set
- **THEN** each appears in `skills/ptp-telemetry-analyze/SKILL.md` and
  `scripts/ptp-telemetry-analyze.js` and in no other skill, command, or script

#### Scenario: Both front doors behave identically

- **WHEN** `/ptp:telemetry analyze` and `/ptp:telemetry-analyze` are each run with no argument, and
  each run with an argument that is not one of the engine's explicit non-selector flags
- **THEN** the no-argument runs render the same breakdown, the argued runs are each reported as
  unsupported without writing anything, neither hands anything to `ptp-change-selector`, and
  `commands/telemetry.md` still describes seven subcommands

#### Scenario: The engine's behaviour is unchanged by the relocation

- **WHEN** `scripts/ptp-telemetry-analyze.js` is diffed after the relocation
- **THEN** only its header comment block differs, `node --check` succeeds, an unrecognised flag still
  exits `2`, and a clean run still exits `0`

## MODIFIED Requirements

### Requirement: A seventh /ptp:telemetry subcommand named analyze exposes the analysis engine

`/ptp:telemetry` SHALL accept a seventh subcommand, `analyze`, which renders the de-nested
LLM-vs-tools work breakdown by running the bundled analysis engine
(`scripts/ptp-telemetry-analyze.js`, delivered by `0039_01_telemetry-analyze-engine`). The
subcommand SHALL be a dispatch entry only: it SHALL NOT restate the engine's methodology, its
arithmetic, its source selection, or its rendering, all of which live in
`skills/ptp-telemetry-analyze/SKILL.md`. Its router arm SHALL invoke that skill rather than
`skills/ptp-telemetry/SKILL.md`, which is the one `/ptp:telemetry` arm whose methodology is not held
by the telemetry substrate skill.

`analyze` SHALL additionally have a direct front door, `commands/telemetry-analyze.md`
(`/ptp:telemetry-analyze`), which dispatches to the same skill. That direct command SHALL NOT be
counted or described as an eighth subcommand: the two front doors are one subcommand, and the
router's count stays **seven**.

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
- **THEN** the subcommand is recognised, the `ptp-telemetry-analyze` skill is invoked, the analysis
  engine's rendered breakdown is reported, and the invocation does not reach the
  unsupported-subcommand path

#### Scenario: The command file counts seven subcommands consistently

- **WHEN** `commands/telemetry.md` is read
- **THEN** `analyze` appears in the frontmatter `description`, the `argument-hint`, the framing
  prose, the subcommand table, and the Step-1 enumeration; no text describes the set as six; and the
  existence of a direct `/ptp:telemetry-analyze` command does not raise the count to eight

#### Scenario: The command delegates rather than restating the engine

- **WHEN** `commands/telemetry.md`'s `analyze` material, or `commands/telemetry-analyze.md`, is read
- **THEN** it names the subcommand, its posture, and its selector posture, and does not duplicate the
  engine's arithmetic rules, source-selection rules, wrapper-span-exclusion invariant, or output
  layout

### Requirement: analyze is a subcommand rather than a report mode, for three recorded structural reasons

`skills/ptp-telemetry-analyze/SKILL.md` SHALL record why `analyze` is a separate subcommand rather
than a mode of `report`, naming three divergences that a mode could not carry without breaking
`report`'s own stated invariants:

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

The same skill SHALL state that a shared **executable** core is **not available**, and why: `report`
has no executable implementation at all — its methodology is model-executed prose, and the bundled
`scripts/ptp-otel-sink.js` implements the receiver, `export`, `setup`, and the lifecycle but no
reporting. The sharing is therefore at the **invariant** level and SHALL be **by reference**:
`analyze` inherits the never-conflate-work-time-with-elapsed-time rule, the **banned**
wall-minus-components subtraction, and the **mandatory, never-suppressed** data-quality footer **by
citing them**, and SHALL restate none of them, so that a later correction to any of the three corrects
`analyze` with no second edit. Those citations SHALL resolve into the telemetry substrate skill under
the declared section-citation convention, so `analyze` names no sibling skill and takes no dependency
on where the `report` methodology comes to live.

This change SHALL NOT alter `report`'s argument parsing, its output, or any of its invariants.

#### Scenario: The three divergences are recorded, not merely implied

- **WHEN** `skills/ptp-telemetry-analyze/SKILL.md` is read
- **THEN** it names the inputs divergence, the blast-radius divergence, and the scope divergence, each
  against the `report` invariant it would otherwise break

#### Scenario: Shared invariants are cited, never restated

- **WHEN** `skills/ptp-telemetry-analyze/SKILL.md` is read
- **THEN** the banned subtraction, the never-conflated figures, and the mandatory footer are inherited
  by citation into the telemetry substrate, and none of their *content* is reproduced — no computation
  formula or span-kind grouping, no non-disjointness argument, no footer item list, no table — while
  **naming** the banned expression is permitted, because it identifies the invariant and the cited
  section puts that same identifier in its own heading

#### Scenario: report is unchanged by the relocation

- **WHEN** the change's diff of `skills/ptp-telemetry/SKILL.md` is inspected
- **THEN** the report-methodology sections have no removed or reworded line, and the file's only edits
  are the replacement of the analyze section by its numbered forwarding stub and the replacement of
  the analyze hard-rules bullets by a single pointer bullet — with no other section renumbered,
  reordered, or reworded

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

- **WHEN** `analyze` runs against a populated store, by either front door
- **THEN** no file under `<telemetry.root>` is created, modified, or deleted — including under any
  epic's `raw/` — and a recursive listing taken before and after the run is identical

#### Scenario: analyze introduces no second pruning point

- **WHEN** the retention rules are inspected after this change, including a case where
  `telemetry.retentionDays` is configured and aged raw files are present
- **THEN** pruning still happens only during `report`, and `analyze` — which reads `raw/` — prunes no
  file

#### Scenario: The posture wording contrasts with report's rather than copying it

- **WHEN** `analyze`'s posture is stated in `skills/ptp-telemetry-analyze/SKILL.md`, in
  `commands/telemetry-analyze.md`, in `commands/telemetry.md`, or in `README.md`
- **THEN** it reads "creates no file, modifies no existing file, and deletes nothing", never "deletes
  only aged raw files", and the contrast with `report`'s third clause is stated as its purpose

#### Scenario: The write deferral is recorded with its reason

- **WHEN** a reader looks for an `analyze` equivalent of `report`'s `write` keyword
- **THEN** the documentation states that there is none, that it is deferred rather than forgotten, and
  that the reason is the absence of a resolved epic to key a path on

### Requirement: /ptp:telemetry analyze is distinguished from the unrelated /ptp:analyze command

The documentation SHALL state explicitly that `/ptp:telemetry analyze` and `/ptp:analyze` are
unrelated commands that collide only by name: `/ptp:analyze` is the read-only investigation command
that writes an analysis doc into a change folder and is specified by the **`analyze`** capability,
while `/ptp:telemetry analyze` renders a telemetry work breakdown, writes nothing, and is specified by
the **`telemetry`** capability. The statement SHALL appear in `skills/ptp-telemetry-analyze/SKILL.md`,
in `commands/telemetry-analyze.md`, in `commands/telemetry.md`, and in `README.md`.

The direct front door `/ptp:telemetry-analyze` SHALL be covered by the same statement: its closer name
makes the collision easier to hit, not harder, so it SHALL NOT be introduced without the
disambiguation stated in its own command file.

Every spec delta for this subcommand SHALL be filed against the **`telemetry`** capability. The
pre-existing `analyze` capability SHALL NOT be modified, because its requirements specify the
investigation command and filing a telemetry-rendering requirement beside them would imply a
relationship that does not exist.

#### Scenario: The collision is stated rather than left to be discovered

- **WHEN** a reader encounters `/ptp:telemetry analyze` or `/ptp:telemetry-analyze` in a command file,
  in a skill, or in the README
- **THEN** the text states that it is not `/ptp:analyze`, and names the different front door, inputs,
  outputs, and capability

#### Scenario: The analyze capability is not touched

- **WHEN** the change's diff is inspected
- **THEN** `openspec/specs/analyze/spec.md` is unmodified and every requirement added or modified by
  this change belongs to the `telemetry` capability
