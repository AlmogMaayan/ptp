## ADDED Requirements

### Requirement: /ptp:telemetry survives the split as a thin router over seven leaf commands

The `/ptp:telemetry` command SHALL be retained — never deleted — after the `ptp-telemetry` monolith is
split into one substrate skill plus seven per-subcommand command+skill leaf pairs. It SHALL accept the
same seven subcommands it accepted before the split (`status`, `report`, `analyze`, `setup`, `start`,
`stop`, `export`) and SHALL dispatch each one to the **same leaf skill** that the corresponding
`/ptp:telemetry-<name>` leaf command dispatches to, so the two front doors cannot diverge.

The substrate skill SHALL keep the name `ptp-telemetry`, so every referrer that cites the skill by
name continues to resolve without edit.

Deleting the `/ptp:telemetry` front door is forbidden by this requirement. The recorded grounds are:
roughly forty hardcoded `/ptp:telemetry <sub>` remediation strings in `scripts/ptp-otel-sink.js`, the
`README.md` walkthroughs and quick-reference card, and `ptp-change-selector`'s Role-B consumer name
`/ptp:telemetry report` all stay valid unchanged; referrers may migrate to leaf spellings
incrementally rather than simultaneously; and a seven-member command family stays discoverable behind
one front door.

#### Scenario: A pre-split invocation keeps working unchanged

- **WHEN** a user or a shipped remediation string invokes `/ptp:telemetry stop`
- **THEN** the router dispatches to the `ptp-telemetry-stop` leaf skill
- **AND** the observable result is the same one `/ptp:telemetry-stop` produces
- **AND** no referrer is required to change its spelling for the invocation to resolve

#### Scenario: The subcommand default and an unsupported subcommand

- **WHEN** `/ptp:telemetry` is invoked with no argument
- **THEN** it is treated as `status`
- **WHEN** it is invoked with a token that is not one of the seven subcommands
- **THEN** it reports the subcommand as unsupported and writes nothing

#### Scenario: The substrate keeps its name

- **WHEN** any of `agents/ptp-apply.md`, `agents/ptp-review.md`, `workflows/ptp-full-apply.js`,
  `ptp-run-at-model`, `ptp-codex-mode`, `ptp-full-apply`, or `scripts/ptp-otel-sink.js` cites the
  skill `ptp-telemetry`
- **THEN** that citation still resolves to the substrate skill after the split
- **AND** that citation requires no edit — a claim about the citing line, not the whole file: a file
  may still be edited elsewhere for a section-number citation whose target moved to a leaf

### Requirement: The router states no per-subcommand methodology

`commands/telemetry.md` SHALL contain only front-door content: the pointer table naming each
subcommand's leaf command and leaf skill, the substrate pointer, the dispatch steps, and the
invariants that belong to the front door itself (no branch guard, no `openspec validate`, no git
write, and no `ptp-run-at-model` — therefore no telemetry auto-start preamble, which is what keeps a
`status` check from starting a process).

It SHALL NOT restate any subcommand's methodology — not `export`'s no-flag/global posture, not
`report`'s write-and-prune posture or `write` keyword, not `analyze`'s no-selector posture, not
`setup`'s confirm-first posture, and not `status`'s Codex preflight. Each such rule SHALL be present
in its owning leaf skill.

The router SHALL pass the remainder of its argument to the dispatched leaf **verbatim** — unparsed,
unreordered, and unexpanded — rather than carrying per-subcommand argument rules of its own.

The single exception SHALL be a one-line signpost that `/ptp:telemetry analyze` is not
`/ptp:analyze`, pointing at the analyze leaf, because mis-routing on that name collision happens at
the front door.

#### Scenario: A rule removed from the router is present in its leaf

- **WHEN** a per-subcommand rule is removed from the router's hard rules
- **THEN** the same rule is locatable in the leaf skill that owns that subcommand
- **AND** if it is not, it is added to that leaf rather than retained in the router

#### Scenario: Argument pass-through carries no subcommand knowledge

- **WHEN** `/ptp:telemetry report write epic:0032` is invoked
- **THEN** the router hands `write epic:0032` to the report leaf exactly as typed
- **AND** the router itself neither strips the `write` keyword nor resolves any change selector

### Requirement: The substrate skill's section numbers are frozen and retired sections are mapped

`skills/ptp-telemetry/SKILL.md` SHALL contain substrate content plus the numbered stubs the leaf
extractions left behind, and nothing else. Its section numbers SHALL be frozen: a section that
survives keeps the number it had before the split, and a retired number is never reused.

The convergence pass SHALL NOT delete any stub. The stub is the second half of the frozen-numbering
guarantee — a retired number keeps a heading so that a `§N` citation resolves in at most one hop —
and it is what allows `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` to carry
roughly 254 `§N` citations without ever being edited. A section retired from a leaf whose content
included substrate subsections SHALL be retained as a **substrate stub** that still holds those
subsections verbatim, so that no substrate rule is orphaned by its parent heading's extraction.

The pass SHALL instead **normalize** the stubs: each stub SHALL name exactly one owning leaf skill,
SHALL restate no behavioral rule the leaf owns, and SHALL keep at the stub any provenance mapping its
own extraction slice published.

The skill SHALL carry exactly one consolidated **retired-section map**, placed after the substrate
map section rather than displacing it, naming for each retired section number the leaf skill that now
owns that content. The map indexes retired **numbers**; the substrate map's registry indexes anchor
**ids**; neither replaces the other. The map is navigation and SHALL NOT restate any behavioral rule,
and SHALL NOT name any number that remained substrate.

Renumbering the surviving sections is forbidden, because external files cite this skill by section
number and a renumbered citation resolves silently to the wrong section.

The auto-start preamble section and the Codex ingestion-layer section SHALL remain in the substrate:
neither is a subcommand behavior, the preamble is invoked by `ptp-run-at-model` rather than by any
subcommand, and the Codex consent-record shape, invocation rendering, and degradation ladder are cited
by `ptp-codex-mode`.

The skill's frontmatter `description` SHALL describe substrate only and SHALL state that each
subcommand's methodology lives in its own `ptp-telemetry-<name>` skill.

#### Scenario: A surviving citation resolves unchanged

- **WHEN** `ptp-codex-mode` cites `ptp-telemetry` §1 or §22, or `ptp-run-at-model` cites §15 or §15.4
- **THEN** those sections still exist in the substrate under those exact numbers
- **AND** neither citation is edited — a claim about those citation lines, not about the whole file:
  `ptp-run-at-model` is edited elsewhere, to repoint its `setup` citations whose target moved

#### Scenario: A retired number is mapped rather than reused

- **WHEN** a reader or agent arrives at a section number that a leaf slice retired
- **THEN** the number still carries a stub heading in the substrate skill, and both that stub and the
  retired-section map name the one leaf skill that now owns it
- **AND** no surviving section has been given that number

#### Scenario: A retained substrate stub keeps its substrate subsections

- **WHEN** a section whose body moved into a leaf also contained substrate subsections
- **THEN** its heading, number, and those substrate subsections remain in the substrate skill,
  classified as substrate, alongside one pointer to the leaf and any provenance mapping its
  extraction slice published
- **AND** no substrate rule that another substrate section depends on is removed by the convergence
  pass
- **AND** where an extraction slice legitimately relocated such a subsection's clauses elsewhere in
  the substrate, the retained stub's provenance mapping names, per clause, the substrate section that
  now carries it — so the subsection is verified as present **or** mapped, never merely absent

### Requirement: The split closes with a dispositioned reference sweep

The convergence pass SHALL close by re-running a repo-wide search for `ptp-telemetry` and
`/ptp:telemetry` and dispositioning every hit into exactly one class: substrate skill-name referrers,
`/ptp:telemetry <sub>` user-facing strings, region citations into the substrate, **hyphenated leaf
references** (a leaf skill name or leaf command, which the search pattern matches by prefix), and the
files the pass itself rewrites. The classes SHALL be applied in a stated precedence so that every hit
lands in exactly one of them. The region-citation class SHALL take precedence over the leaf-reference
class, so that a citation naming a leaf skill is dispositioned as a citation and receives the
citation-resolution check; and the leaf-reference class SHALL take precedence over the substrate
skill-name class, so that a leaf name is not counted as a reference to the substrate skill. Without
both orderings the closure condition could not be satisfied.

Substrate skill-name referrers and user-facing `/ptp:telemetry <sub>` strings SHALL be left
byte-identical **by this pass** — in particular, the hardcoded remediation strings in
`scripts/ptp-otel-sink.js` SHALL NOT be rewritten to leaf-command spellings, because they are correct
as written and rewriting a shipped script's user-visible output would be a behavior change inside a
documentation pass. Byte-identity is asserted over the hunks this pass introduces, not over the
working tree, since the pass runs after its eight sibling slices have already edited some of the same
files.

The pass SHALL NOT edit `scripts/ptp-otel-sink.js` or `scripts/ptp-telemetry-analyze.js` at all,
including their `§N` header citations: those two executables are a closed exemption that keeps the
`§N` notation, and their citations resolve through the retained stubs rather than by being rewritten.

Cross-file citations whose target moved into a leaf SHALL be repointed at the owning leaf skill by
changing the **skill name** while keeping the **anchor id** unchanged, preserving the repository's
`` `skill` [anchor-id] `` citation shape. A citation whose target remained substrate SHALL NOT be
repointed — in particular the environment-key section and the raw-store immutability section, which
were reclassified substrate and remain in the substrate skill even though the sections that once
contained them were extracted.

`README.md` SHALL name both the surviving router and all seven leaf commands across its three
telemetry surfaces — its telemetry section, its skills table, and its quick-reference card — and its
skills table SHALL carry one substrate row plus one row per leaf skill.

The sweep SHALL be reported as a dispositioned list rather than asserted as complete, and the change
SHALL pass `openspec validate --strict`.

#### Scenario: The sweep leaves the unaffected classes untouched

- **WHEN** the sweep completes
- **THEN** no substrate skill-name referrer and no `/ptp:telemetry <sub>` string has been modified by
  this pass
- **AND** both `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` are byte-identical to
  their pre-pass content

#### Scenario: A moved section's citation is repaired

- **WHEN** a file cites a `ptp-telemetry` region whose content a leaf slice moved
- **THEN** the citation is repointed at the leaf skill that now owns it, with its anchor id unchanged
- **AND** that anchor id exists as an anchor sentinel in that leaf skill

#### Scenario: A citation into a promoted substrate subsection is left alone

- **WHEN** a file cites a subsection that was reclassified substrate but sat inside a section a leaf
  slice extracted
- **THEN** the citation still names the substrate skill `ptp-telemetry` and is not repointed
- **AND** that subsection is still present in the substrate skill, beneath its retained stub heading

#### Scenario: Documentation names both spellings

- **WHEN** a reader consults `README.md`
- **THEN** each of the three telemetry surfaces — the telemetry section, the skills table, and the
  quick-reference card — names the `/ptp:telemetry` router and all seven `/ptp:telemetry-<name>` leaf
  commands
- **AND** the quick-reference card lists all seven subcommands, including `analyze`

## MODIFIED Requirements

### Requirement: A seventh /ptp:telemetry subcommand named analyze exposes the analysis engine

`/ptp:telemetry` SHALL accept a seventh subcommand, `analyze`, which renders the de-nested
LLM-vs-tools work breakdown by running the bundled analysis engine
(`scripts/ptp-telemetry-analyze.js`, delivered by `0039_01_telemetry-analyze-engine`). The
subcommand SHALL be a dispatch entry only: it SHALL NOT restate the engine's methodology, its
arithmetic, its source selection, or its rendering, all of which live in the
`ptp-telemetry-analyze` leaf skill. Its router arm SHALL invoke that leaf skill — exactly as every
other router arm invokes its own leaf skill, none of them being held by the substrate skill any more.

`analyze` SHALL additionally have a direct front door, `commands/telemetry-analyze.md`
(`/ptp:telemetry-analyze`), which dispatches to the same skill. That direct command SHALL NOT be
counted or described as an eighth subcommand: the two front doors are one subcommand, and the
router's count stays **seven**.

`commands/telemetry.md` SHALL name `analyze` in its frontmatter `description`, in its
`argument-hint`, in the framing prose that counts the accepted subcommands (which SHALL read
**seven**, not six), and — decisively — in the router's **pointer table**, which is the dispatch
enumeration step 1 reads, so that an `analyze` invocation dispatches to the `ptp-telemetry-analyze`
leaf skill rather than reaching the "report any other subcommand as unsupported without writing
anything" path. No occurrence of the word "six" describing the subcommand set SHALL remain.

The `argument-hint` SHALL name all seven subcommands. Its former per-subcommand parentheticals —
that `analyze` takes no selector and that `export` takes no flag and no argument — SHALL NOT be
retained at the front door, because a per-subcommand rule stated at the door is exactly the
duplication the split removes. Each such rule SHALL instead be present in its owning leaf skill
(`ptp-telemetry-analyze` and `ptp-telemetry-export` respectively), verified present there **before**
it is dropped from the router.

The router's terminal-state step SHALL relay the leaf's reported result unaltered, which for
`analyze` is the rendered breakdown, stated so that it names no written path, because `analyze`
writes none.

#### Scenario: analyze dispatches instead of being refused

- **WHEN** a user runs `/ptp:telemetry analyze`
- **THEN** the subcommand is recognised, the `ptp-telemetry-analyze` leaf skill is invoked, and the
  analysis engine's rendered breakdown is reported
- **AND** the invocation does not reach the unsupported-subcommand path

#### Scenario: The command file counts seven subcommands consistently

- **WHEN** `commands/telemetry.md` is read
- **THEN** `analyze` appears in the frontmatter `description`, the `argument-hint`, the framing
  prose, and the pointer table; no text describes the set as six; and the existence of a direct
  `/ptp:telemetry-analyze` command does not raise the count to eight

#### Scenario: A dropped argument-hint parenthetical is present in its leaf

- **WHEN** the `export` no-flag/no-argument parenthetical and the `analyze` no-selector parenthetical
  are removed from the router's `argument-hint`
- **THEN** the `export` rule is locatable in `ptp-telemetry-export` and the `analyze` rule in
  `ptp-telemetry-analyze`
- **AND** if either is absent it is added to that leaf rather than retained in the router

#### Scenario: The command delegates rather than restating the engine

- **WHEN** `commands/telemetry.md`'s `analyze` material is read
- **THEN** it names the subcommand, its leaf command, and its leaf skill, and does not duplicate the
  engine's arithmetic rules, source-selection rules, wrapper-span-exclusion invariant, selector
  posture, or output layout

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
After the router is reduced to a dispatcher, `commands/telemetry.md` SHALL carry **no enumeration of
no-selector subcommands at all**: the front door states no subcommand's selector posture, and each
posture is stated where it is owned — `analyze`'s in `ptp-telemetry-analyze` and the
one-selector-resolving-subcommand rule in `ptp-telemetry-report`. The rule stays true because it is
stated in its owning leaf, not because it is restated at the door.

`skills/ptp-change-selector/SKILL.md`'s §Role B statement that the other `/ptp:telemetry`
subcommands take no selector is quantified over the non-`report` subcommands and stays true with a
seventh non-selector subcommand; it needs no edit on that ground.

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

#### Scenario: The front door enumerates no selector postures

- **WHEN** the rewritten `commands/telemetry.md` is read
- **THEN** it contains no list of which subcommands take a selector and which do not
- **AND** the rule that `report` is the one selector-resolving subcommand is locatable in
  `ptp-telemetry-report`, and `analyze`'s no-selector posture in `ptp-telemetry-analyze`
