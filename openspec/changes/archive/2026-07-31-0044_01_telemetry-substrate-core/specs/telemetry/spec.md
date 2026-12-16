# telemetry — spec delta for 0044_01_telemetry-substrate-core

## ADDED Requirements

### Requirement: The telemetry skill is explicitly partitioned into substrate and leaf regions

`skills/ptp-telemetry/SKILL.md` SHALL declare, in the file itself, which of its regions are **shared
substrate** — the contract other ptp components and every `/ptp:telemetry` subcommand depend on — and
which are **leaf** methodology owned by exactly one subcommand.

The partition SHALL be carried by an anchor sentinel of the form
`<!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->` placed on the
line immediately above the heading it anchors. A sentinel SHALL open a region extending to the next
sentinel at the same or shallower heading depth, so that a `leaf` section MAY contain a `substrate`
subsection and a `substrate` section MAY contain subsections that serve a leaf without changing class.
Regions SHALL nest rather than terminate one another: a heading's class SHALL be that of the nearest
preceding sentinel at the same or shallower depth than the heading — the innermost governing region —
and every heading in the numbered body SHALL have exactly one such governing region.
`owner` SHALL be present on every `class=leaf` sentinel and absent from every `class=substrate` one.

The partition SHALL span the skill's numbered body — its `## 0` section through the end of its last
numbered section — and the last region SHALL terminate at the `## Hard rules` heading. The two
unnumbered sections that bracket the numbered body, `## Purpose` and `## Hard rules`, SHALL be
outside the partition and SHALL NOT be carried away by any leaf extraction.

Substrate SHALL comprise the config resolution, store layout, ledger record, append protocol,
gate/failure ordering, write points, CSV dual-write, OTLP receiver including its identity/health wire
contract, span record with its 26-column schema and both mapping tables, ledger join, lockfile/state
contract, auto-start preamble, and Codex telemetry sections — plus the raw store's mutability
contract, the telemetry `env` key block, the banned wall-minus-components subtraction, both
never-conflated work-versus-elapsed figures, and the mandatory data-quality-footer obligation.

Every one of the seven `/ptp:telemetry` subcommands SHALL own at least one `class=leaf` region, so
that each later extraction slice has an explicit cut line. Where a subcommand's methodology sits
inside an otherwise-substrate section — as the `start` and `stop` procedures do inside the shared
sink-lifecycle section — the subcommand's own subsections SHALL carry `class=leaf owner=<subcommand>`
sentinels while the shared lifecycle contract around them stays substrate.

This partition SHALL be a classification only: no methodology is removed, no leaf skill or command is
created, and `/ptp:telemetry`'s behavior is unchanged in every subcommand.

#### Scenario: A reader determines a section's class from the file

- **WHEN** a reader or a later change opens `skills/ptp-telemetry/SKILL.md` at any `##` or `###`
  heading inside the numbered body
- **THEN** exactly one anchor sentinel governs that heading, naming its class and — when the class is
  `leaf` — the subcommand that owns it

#### Scenario: The normative tail is not swept into the last leaf

- **WHEN** the file's final numbered section is `leaf` and the begin-only region rule is applied to
  the unanchored `## Hard rules` heading that follows it
- **THEN** `## Hard rules` is outside the partition rather than inside that leaf's region, and
  extracting that leaf leaves `## Hard rules` in `skills/ptp-telemetry/SKILL.md`

#### Scenario: A leaf section contains a substrate subsection

- **WHEN** a `class=leaf` section contains a subsection whose class is `substrate`
- **THEN** the subsection carries its own `class=substrate` sentinel, the next subsection at the same
  depth carries a `class=leaf` sentinel that returns the region to leaf, and the substrate subsection
  stays in `skills/ptp-telemetry/SKILL.md` when the leaf is extracted

#### Scenario: The skill keeps its identity

- **WHEN** any file that references the skill by name is resolved after the change
- **THEN** the skill is still named `ptp-telemetry`, still lives at `skills/ptp-telemetry/SKILL.md`,
  and its frontmatter `description` is unchanged, so every existing referrer resolves without edit

### Requirement: Every citable section carries a stable number-independent anchor

Every `##` section of `skills/ptp-telemetry/SKILL.md`'s **numbered body** SHALL carry an anchor id —
the unnumbered `## Purpose` and `## Hard rules` are outside the partition and carry none — and a `###`
subsection SHALL carry one when its class differs from its parent's, when it must close a nested
region, when it is cited **by anchor** from another file, or when it is cited across a
substrate/leaf boundary within the file. Citations from the two `§N`-exempt bundled executables SHALL
NOT by themselves require an anchor on their target, since those citations remain number-keyed.
Likewise a subsection cited only from elsewhere within `skills/ptp-telemetry/SKILL.md` by section
number, and meeting none of the four conditions above, SHALL NOT require an anchor — frozen numbering
already keeps such a citation valid.

The "cited across a substrate/leaf boundary" condition SHALL be discharged **exhaustively in the
leaf→substrate direction**: every `substrate` section or subsection cited from any `leaf` region
inside `skills/ptp-telemetry/SKILL.md` SHALL carry an anchor, so that no extracted leaf is ever
obliged to cite by anchor a substrate target that has no anchor to name. A `leaf` subsection cited
only from another `leaf` region SHALL NOT acquire an anchor on that ground alone: it is private to the
subcommand that owns it, and such a citation is resolved by frozen numbering and the extracted
section's redirect stub instead.

An anchor id SHALL be kebab-case, derived from the section's subject rather than its number, and
unique within the file. Anchor ids SHALL be stable for the life of the plugin; renaming one is a
breaking change to every citer.

The skill SHALL carry an anchor registry listing every anchor with its section, class, and owner, and
the registry SHALL be in exact bijection with the sentinels — every id appearing once in each, with
no duplicates on either side.

#### Scenario: The registry and the sentinels agree

- **WHEN** the set of `id=` values in the file's sentinels is compared with the first column of the
  anchor registry
- **THEN** the two sets are equal and neither contains a duplicate

#### Scenario: A subsection needs no anchor

- **WHEN** a `###` subsection shares its parent's class, closes no nested region, and is cited from
  nowhere outside its own region
- **THEN** it carries no sentinel and is governed by its parent's region

#### Scenario: A leaf cites a substrate subsection across the boundary

- **WHEN** a `class=leaf` region cites a `class=substrate` section or subsection of the same file
- **THEN** that target carries a registered anchor, so the leaf can convert the citation to the
  anchor form once extraction makes it cross-file

#### Scenario: A leaf cites another leaf's subsection

- **WHEN** a `class=leaf` region cites a subsection owned by a different `class=leaf` region
- **THEN** the cited subsection acquires no anchor on that ground, and the citation keeps its section
  number and resolves through the redirect stub the extracting change leaves behind

### Requirement: Section numbering is frozen and leaf extraction never renumbers

Section numbers in `skills/ptp-telemetry/SKILL.md` SHALL never change and a vacated number SHALL
never be reused for different content; the file SHALL NOT be renumbered.

When a leaf's methodology is extracted into its own skill, the leaf's heading — at its original
depth, whether a section or a subsection — and its number SHALL be retained as a **redirect stub**
whose body is a single line naming the skill the methodology moved to, and the extracted skill SHALL preserve the leaf's subsection numbering, so that a `§N` or `§N.M`
citation made before the extraction still resolves afterwards.

A leaf section that contains any `substrate` subsection SHALL NOT be vacated outright: its heading
and number SHALL be retained as a substrate stub carrying those subsections and a pointer to the
extracted skill, so that no substrate subsection is ever left without a parent heading and no
citation of it is ever orphaned. This SHALL apply to every such leaf parent, including one whose
substrate subsections are cross-subcommand invariants rather than promotions.

This rule SHALL be stated in the file's `## Hard rules`, grounded in the roughly 400 `§N` citations
inside the skill and the roughly 250 more inside `scripts/ptp-otel-sink.js` and
`scripts/ptp-telemetry-analyze.js`, whose header comments are normative.

The guarantee this buys the bundled scripts SHALL be **citation resolvability**, not byte-immutability:
no later change SHALL rewrite a `§N` citation token in either script, alter the section-numbering
convention those citations rely on, or change any logic, behavior, or executable line in them. A later
change MAY repoint a script header's **file-identity** pointer — the `Normative contract:` line naming
the file that owns the methodology the script implements — and only when that change actually relocates
that methodology, since frozen numbering cannot make such a line stay true across a move.

Accordingly this change SHALL NOT modify either script at all, and SHALL NOT convert the skill's
internal `§N` citations.

#### Scenario: A leaf is extracted in a later change

- **WHEN** a later change moves a leaf section's methodology out of `skills/ptp-telemetry/SKILL.md`
- **THEN** the remaining sections keep their existing numbers, the vacated number is not reused, a
  redirect stub carrying that number names the leaf's new skill, and every surviving `§N` /
  `§N.M` citation in the skill and in both bundled scripts still resolves — the bundled scripts cite
  leaf subsections heavily, and this is what lets every one of their citations stay unedited

#### Scenario: A relocation falsifies a script header's file-identity pointer

- **WHEN** a later change moves the methodology a bundled script implements into its own skill, so the
  script header's `Normative contract:` line names a file that is now only a redirect stub
- **THEN** that change may repoint that comment line at the new owning file, and changes nothing else
  in the script — no `§N` citation token, no logic, no executable line

#### Scenario: The extracted leaf held a promoted substrate subsection

- **WHEN** a later change extracts a leaf section that contains a `class=substrate` subsection
- **THEN** the section's heading and number are retained as a substrate stub holding that subsection
  plus a pointer to the new skill, and the subsection's anchor id and `§N` citations are unchanged

#### Scenario: The bundled scripts are untouched

- **WHEN** this change's diff is inspected
- **THEN** neither `scripts/ptp-otel-sink.js` nor `scripts/ptp-telemetry-analyze.js` appears in it

### Requirement: A leaf reference contract governs what a leaf cites and what it may restate

`skills/ptp-telemetry/SKILL.md` SHALL state a leaf reference contract with these rules:

- A leaf SHALL NOT restate a substrate normative statement; it cites the substrate anchor instead.
- A leaf MAY hold a second copy of a substrate value only where the substrate itself pins that
  duplication by design — today only the single-source rule governing the two mapping tables and
  their one executable copy — and a leaf SHALL NOT license any new duplication.
- A citation from another file of a section that **carries a registered anchor** SHALL name that
  anchor rather than the section number. The `§N` form SHALL be retained in three closed cases and no
  others: inside `skills/ptp-telemetry/SKILL.md`; inside the two bundled executables
  `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js`, as a named two-file exemption
  whose normative header citations stay on `§N` because frozen numbering keeps them valid and
  rewriting a shipped executable's citation form carries behavior risk for no gain; and in a citation
  whose target carries no registered anchor — necessarily a leaf-owned subsection of a different leaf,
  which resolves through frozen numbering and that leaf's redirect stub. The third case SHALL NOT
  apply to any `substrate` target: a leaf citing an unanchored substrate section is evidence of a
  missing anchor, and the registry SHALL be amended rather than the citation downgraded.
- An extracted leaf SHALL open with a *Substrate dependencies* list naming the anchors it relies on.

#### Scenario: A leaf needs a substrate rule

- **WHEN** an extracted leaf skill needs a rule the substrate defines
- **THEN** it cites the substrate anchor and restates none of the rule, and its *Substrate
  dependencies* list names that anchor

#### Scenario: An external file cites the skill

- **WHEN** a file other than `skills/ptp-telemetry/SKILL.md` and the two exempt bundled executables
  cites one of its **anchored** sections
- **THEN** the citation names the anchor id, and the citing sentence still names the
  `ptp-telemetry` skill so name-based resolution is unaffected

#### Scenario: A bundled executable's header cites the skill

- **WHEN** `scripts/ptp-otel-sink.js` or `scripts/ptp-telemetry-analyze.js` cites a section in its
  normative header comment
- **THEN** the `§N` form is retained unedited, because frozen numbering keeps it valid

### Requirement: Substrate never depends on a leaf, and back-references are non-normative

A citation from a substrate region into a leaf region SHALL be permitted only where the cited target
carries a registered anchor, and only as a non-normative pointer. This rule governs direction and
normativity, not notation: such a pointer written inside `skills/ptp-telemetry/SKILL.md` retains the
`§N` form, and is converted to the anchor form by the change that extracts its target. A substrate rule SHALL NOT depend normatively on a
statement owned by a leaf; where such a dependency exists, the depended-upon statement SHALL be
promoted to substrate rather than cited across the boundary.

Two such promotions SHALL be recorded: the raw store's mutability contract — depended upon by the raw
entry envelope's append-only, immutable, single-writer assertion, which the receiver's port-drift gate
exists to protect — and the telemetry `env` key block, depended upon by the OTel-attribute mapping's
column-population gate and by the auto-start preamble's four-key environment gate, and already cited
by `skills/ptp-run-at-model/SKILL.md` as the single place those keys are enumerated. Both SHALL remain
in `skills/ptp-telemetry/SKILL.md` when the `export` and `setup` leaves are extracted.

#### Scenario: A substrate rule would depend on leaf methodology

- **WHEN** a substrate statement's correctness requires a statement currently sitting inside a leaf
  section
- **THEN** that statement is reclassified `substrate` in place and recorded in the anchor registry as
  a promotion, rather than being cited across the boundary

#### Scenario: A substrate section points at a leaf for context

- **WHEN** a substrate section names a leaf section as the other consumer of a shared basis, or as
  where a rule is applied
- **THEN** the pointer targets a registered anchor, carries no normative load on the substrate side,
  and does not prevent the leaf from being extracted
