# telemetry — spec delta for 0044_06_telemetry-export-leaf

## ADDED Requirements

### Requirement: The export contract lives in a dedicated command and skill

The `export` contract SHALL live in a dedicated skill at `skills/ptp-telemetry-export/SKILL.md`, with a
dedicated command at `commands/telemetry-export.md` exposing it as `/ptp:telemetry-export`, rather than
as a section of `skills/ptp-telemetry/SKILL.md`. The command SHALL follow the established shape —
frontmatter carrying `description` and `argument-hint`, a framing paragraph, a `## Steps` section whose
first step invokes the skill via the Skill tool and whose last step STOPs at the skill's terminal state,
and a `## Hard rules` section — and SHALL NOT restate the skill's methodology. Because `export` accepts
no flag, no argument, and no selector, the command's `argument-hint` SHALL say so.

The skill SHALL hold the material previously carried by §12.2 through §12.6 of
`skills/ptp-telemetry/SKILL.md` — the global no-flag/no-argument/no-selector re-derivation of every
`spans.csv` from the raw store, the determinism contract with its total row ordering and staged
replace-rename, the torn-line tolerance, the refuse-while-a-receiver-is-live rule, and the
partial-failure reporting — with **no clause lost and no clause weakened or strengthened**, and
**at those same section numbers**: the skill's sections SHALL be numbered `12.2` through `12.6`, not
renumbered, so that a `§12.N` citation made before the extraction still identifies the same content
afterwards.

The skill SHALL **cite rather than restate** the contracts owned elsewhere: the raw store's
append-only, immutable, single-writer contract, the span record and its 26-column CSV schema, the two
mapping tables, and the ledger join all remain the substrate's, and the derivation itself remains
`scripts/ptp-otel-sink.js`'s, which the skill SHALL invoke and whose single JSON result it SHALL relay.

As an extracted leaf the skill SHALL honor the substrate's leaf reference contract: it SHALL open
with a *Substrate dependencies* list naming the substrate anchors it relies on, SHALL cite each of
those contracts by **anchor id together with the `ptp-telemetry` skill's name** rather than by
section number, and SHALL introduce no duplicated substrate value the substrate does not itself pin.
Where a section the skill takes over already carries a registered anchor id, the skill SHALL carry
that id unchanged onto the relocated section, so citations of it survive the move.

`skills/ptp-telemetry/SKILL.md` SHALL NOT retain a copy of the moved contract. Its frontmatter
`description` SHALL NOT be edited by this change: a skill `description` is what routing reads and a
stale ownership claim is a real cost, but that one line names every subcommand and each of the seven
leaf extractions would excise its own clause from it, so the trim SHALL be performed once, for all
seven clauses, by the router-and-docs change that follows them. Until then the retained `## 12`
pointer is what redirects a reader or router that lands on the monolith.

This change SHALL modify neither `scripts/ptp-otel-sink.js` nor `scripts/ptp-telemetry-analyze.js` nor
`README.md`, SHALL NOT alter the raw store's append-only posture, and SHALL NOT add any flag, argument,
or selector to `export`.

#### Scenario: The export contract is read without the monolith

- **WHEN** a reader needs `export`'s complete contract
- **THEN** `skills/ptp-telemetry-export/SKILL.md` states it in full — the global re-derivation, the
  determinism and ordering rules, the torn-line tolerance, the refusal, and how it is run — without
  requiring `skills/ptp-telemetry/SKILL.md`'s ledger, receiver, report, or analysis material

#### Scenario: The extracted leaf declares and cites its substrate dependencies

- **WHEN** `skills/ptp-telemetry-export/SKILL.md` is read
- **THEN** it opens with a *Substrate dependencies* list naming the substrate anchors it relies on —
  including the raw store's mutability contract, the span record, the two mapping tables, and the
  ledger join — cites each of them by anchor id together with the `ptp-telemetry` skill's name rather
  than by section number, restates none of them as a rule of its own, and carries unchanged the
  registered anchor ids of the sections it took over

#### Scenario: The dedicated command delegates rather than restating

- **WHEN** `commands/telemetry-export.md` is read
- **THEN** it carries `description` and `argument-hint` frontmatter, states that `export` takes no
  argument, invokes the `ptp-telemetry-export` skill in its first step, STOPs at that skill's terminal
  state, and duplicates none of the determinism, torn-line, or refusal methodology

#### Scenario: The monolith keeps no second copy and no stale ownership claim

- **WHEN** `skills/ptp-telemetry/SKILL.md` is read after this change
- **THEN** it states none of the moved `export` contract, and its frontmatter `description` is
  byte-identical to before — the ownership claim is left for the single later pass that trims all
  seven subcommand clauses at once

#### Scenario: The extraction changes no behavior and no executable

- **WHEN** the change is applied
- **THEN** `scripts/ptp-otel-sink.js`, `scripts/ptp-telemetry-analyze.js`, and `README.md` are
  unmodified, the raw store remains append-only, and `export` still accepts no flag, no argument, and
  no selector

### Requirement: Both export entry points resolve to the one skill

`/ptp:telemetry export` SHALL continue to work, and its arm in `commands/telemetry.md` SHALL be rewired
to invoke the `ptp-telemetry-export` skill instead of `ptp-telemetry`. `/ptp:telemetry-export` and
`/ptp:telemetry export` SHALL therefore reach the same skill and SHALL behave identically — the same
global re-derivation, the same rejection of any flag or selector, and the same single refusal line
naming `/ptp:telemetry stop` — so the two front doors cannot drift.

The rewire SHALL be confined to the `export` arm: the other six subcommand arms of
`commands/telemetry.md` SHALL continue to invoke the `ptp-telemetry` skill, and this change SHALL NOT
re-shape the router beyond that arm.

`export` SHALL remain the only subcommand this change touches: it SHALL NOT gain a selector, and
`report` SHALL remain the one `/ptp:telemetry` subcommand that resolves a change selector.

#### Scenario: The router arm reaches the extracted skill

- **WHEN** `/ptp:telemetry export` is invoked
- **THEN** `commands/telemetry.md` routes it to the `ptp-telemetry-export` skill, and the outcome —
  including a refusal naming `/ptp:telemetry stop` while a receiver for this store is live — is
  identical to invoking `/ptp:telemetry-export`

#### Scenario: The other arms are untouched

- **WHEN** `commands/telemetry.md` is read after this change
- **THEN** its `status`, `report`, `analyze`, `setup`, `start`, and `stop` arms still invoke the
  `ptp-telemetry` skill, and only the `export` arm names `ptp-telemetry-export`

### Requirement: Every section citation of the extracted export material still resolves

The extraction SHALL leave every existing `§12.x` citation of `skills/ptp-telemetry/SKILL.md`
resolvable in **at most one hop**, including the citations in files this change does not modify —
comments in `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js`.
`skills/ptp-telemetry/SKILL.md` SHALL therefore retain its `## 12. export` heading and number as a
**substrate stub**: the raw store's mutability contract held unchanged at `§12.1`, followed by a
single line naming the destination command and skill. Because the extracted skill preserves the section
numbers, that one line is sufficient — a `§12.N` citation reaches the stub, the stub names the new
home, and `§12.N` there is the same content. The stub SHALL NOT carry a provenance map, and the
extracted skill SHALL NOT carry one either; deleting the section outright SHALL NOT satisfy this
requirement.

The extracted skill SHALL cite sibling behavior by **command name** (`/ptp:telemetry stop`) — never by
a file path whose existence this change does not itself guarantee.

The raw store's mutability contract SHALL remain in `skills/ptp-telemetry/SKILL.md` at `§12.1`,
verbatim and at that number, because it is substrate: it binds the receiver, which is its only writer,
as much as it binds `export`, and the substrate is that same document rather than a separate file. It
SHALL NOT be renumbered, retitled, relocated to another section, copied into
`skills/ptp-telemetry-export/SKILL.md`, or deleted — so each of its four clauses (the
append-only/immutable/single-writer contract, the absence of `record_id`/supersession/dedup/
last-entry-wins, at-least-once delivery with preserved multiplicity, and the `(trace_id, span_id)`
capability note with its id-less-events limit) keeps exactly one authority, and `§12.1` resolves in
**zero** hops. Its sole permitted edit is repointing its outbound reference to the determinism
material this change moves out.

Where a substrate section carries a non-normative pointer at material this change extracts, this
change SHALL convert that pointer to cite the extracted skill by anchor id, and SHALL convert no other
citation site. Two such pointers exist: the `§12.5` pointer in the receiver-lifecycle material, whose
target already carries a registered anchor; and the `§12.3` pointer inside the retained raw-store
contract itself, whose target carries none — so this change SHALL mint an anchor for the determinism
section in the extracted skill and cite that, because a substrate→leaf pointer is permitted only
through a registered anchor.

An extraction that moves an anchored section out of `skills/ptp-telemetry/SKILL.md` SHALL keep every
affected anchor registry in exact bijection with its file's sentinels. This change SHALL therefore
remove from the monolith's registry the rows for the anchors that leave with the `export` sections,
SHALL reclassify the retained `export` section's registry row to `substrate`, and the extracted skill
SHALL carry its own registry listing exactly the anchors its own sentinels declare — the two inherited
ids plus the newly minted determinism id. An anchor SHALL NOT be listed in the registry of a file that
does not carry its sentinel.

#### Scenario: The extracted skill keeps the section numbers

- **WHEN** a `§12.4` reference in a comment of `scripts/ptp-otel-sink.js` is followed after this change
- **THEN** the monolith's `## 12. export` stub names `skills/ptp-telemetry-export/SKILL.md`, and that
  skill's `§12.4` is the torn-line contract — the same number identifying the same content, with no
  provenance map consulted

#### Scenario: No registry claims an anchor it does not carry

- **WHEN** either `skills/ptp-telemetry/SKILL.md` or `skills/ptp-telemetry-export/SKILL.md` is checked
  after this change
- **THEN** the set of anchor ids in that file's registry table equals the set of ids in that file's
  sentinels, in both directions — the monolith lists neither of the two ids that moved, and the
  extracted skill lists all three it now carries

#### Scenario: A script comment citing the moved section still resolves

- **WHEN** a reader follows a `§12.4` reference from a comment in `scripts/ptp-otel-sink.js`
- **THEN** `skills/ptp-telemetry/SKILL.md`'s `## 12. export` pointer names `§12.4`'s new home in
  `skills/ptp-telemetry-export/SKILL.md`, and the reader reaches the torn-line contract in one hop

#### Scenario: Each raw-store contract clause has exactly one authority

- **WHEN** any clause of the raw store's mutability contract — append-only/immutable/single-writer, the
  absence of `record_id`/supersession/dedup/last-entry-wins, at-least-once delivery with preserved
  multiplicity, or the `(trace_id, span_id)` capability note — is searched for after this change
- **THEN** it is found in exactly one place, `skills/ptp-telemetry/SKILL.md` at `§12.1`, under the
  retained `## 12. export` heading — never in `skills/ptp-telemetry-export/SKILL.md`, never at a
  different section number, and never nowhere

#### Scenario: The retained stub keeps the promoted subsection resolvable

- **WHEN** a reader follows a `§12.1` reference from `skills/ptp-telemetry/SKILL.md` or from a
  bundled script comment after this change
- **THEN** it lands directly on the unchanged contract at `§12.1`, with no hop through the provenance
  map, because the section was retained rather than moved

#### Scenario: A substrate pointer at the extracted refusal is converted

- **WHEN** the receiver-lifecycle material states that `export` refuses while the receiver is live
- **THEN** its pointer names the extracted `ptp-telemetry-export` skill's refusal section rather than
  a section number that no longer exists in this file, and no other citation site in the monolith is
  retargeted by this change
