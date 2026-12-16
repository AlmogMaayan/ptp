# Design — 0044_08_telemetry-report-leaf

`proposal.md > Design` is the summary. This is the substance: the component boundaries, the two
reference-breakage directions and how each is closed, the exact edit grammar that makes "verbatim" a
checkable claim, the cross-slice seams, and the decisions that were made rather than inherited.

---

## 1. Component boundaries after the split

| Unit | Responsibility | Depends on |
|---|---|---|
| `skills/ptp-telemetry/SKILL.md` (substrate) | Config resolution **including `telemetry.retentionDays`**; store layout; the ledger record and append protocol; the span record, `spans.csv`, and the mapping tables; the ledger join; the raw store and its `YYYYMMDD.ndjson` calendar-date basis; **§17.0's banned subtraction and §17.1/§17.2's two never-conflated figures**; the **data-quality-footer obligation** (§19); the Codex contract | nothing in this slice |
| `skills/ptp-telemetry-report/SKILL.md` **(new)** | The `report`-owned regions of §§16–21 — §16, §17.3–§17.7, §18, §19.1–§19.5, §20, §21, **at those numbers** | the substrate, **by anchor** — including five anchors this slice adds |
| `commands/telemetry-report.md` **(new)** | `/ptp:telemetry-report` front door — thin wrapper, parses nothing | the report skill |
| `commands/telemetry.md` (router) | Subcommand dispatch; the `report` arm now targets the report skill | the report skill, plus six sibling targets |

The interface between the two skills is **prose citation by `0044_01` anchor id** (this slice
adding the five anchors `0044_01` had no citer for), and it is one-way: the
report skill reads the substrate; the substrate never reads back. `0044_01`'s leaf reference contract
governs it — LR-1 (a leaf never restates a substrate normative statement), LR-3 (a cross-file citation
names the anchor, not the number), LR-4 (a leaf opens with a *Substrate dependencies* list), and LR-5
(the substrate never depends on the leaf). The interface between each front
door and the skill is **one raw argument string**, unparsed.

**Can a reader understand the report skill without reading the substrate?** Yes for every
report-owned rule; no for the two headline figures and the banned subtraction (§17.0–§17.2), which are
substrate and are cited, nor for the meaning of `duration_ms`, `span_kind`, `tool_class`, `phase`,
`agent_role`, `change_id`, and the store paths — which is the correct dependency direction and is
exactly the by-reference posture the whole telemetry contract already uses. The two figures being
substrate is not incidental: `analyze` inherits them, so a copy in this skill would be a second
source of truth for the contract's most-cited arithmetic.

---

## 2. The two directions of reference breakage

This is the design problem. Everything else follows from it.

### 2.1 Inbound — who cites §16–§21 by number

- `skills/ptp-telemetry/SKILL.md` §23 (analyze): `§16.2`, `§17.0`, `§17.1`, `§17.2`, `§17.4`, `§19`,
  `§19.1`, `§20.1`, `§20.2`, `§21`.
- `skills/ptp-telemetry/SKILL.md` `## Hard rules`: **two** `analyze` bullets — the
  dispatched-by-name bullet (citing `§17.4`) and the takes-no-selector bullet (citing `§17.0`,
  `§17.1`, `§17.2`, `§19`).
- `openspec/specs/telemetry/spec.md`: several requirements referring to the report methodology.

Every one of those sites is owned by **another slice** (§23 is being moved by `0044_07`; the spec is
shared by all nine). Editing them from here is the merge problem option B lost on.

Note that several of those inbound citations — `§17.0`, `§17.1`, `§17.2`, `§19` — target material that
is **not moving at all**: `0044_01` classifies it substrate. Those resolve after the split for the
simplest possible reason, which is that nothing happened to them.

**Closure: preserved numbering plus a retained heading.** `0044_01`'s frozen-numbering requirement
settles the mechanism, and it is not this slice's to choose: *"the extracted skill SHALL preserve the
leaf's subsection numbering, so that a `§N` or `§N.M` citation made before the extraction still
resolves afterwards."* So `§17.4` is `§17.4` in `ptp-telemetry-report`, `§21.2` is `§21.2`, and every
inbound citation resolves **without any mapping to apply**. The six headings `## 16.`–`## 21.` remain
in the monolith in the two forms `0044_01` defines:

| Heading | Form | What stays in the monolith |
|---|---|---|
| `## 16.` | plain redirect stub | one pointer line |
| `## 17.` | **retained substrate stub** | §17.0, §17.1, §17.2 **verbatim**, its `report-headline-numbers` sentinel kept but flipped to `class=substrate` — the id names the headline numbers, which is exactly what stays — plus one pointer line for §17.3–§17.7 |
| `## 18.` | plain redirect stub | one pointer line |
| `## 19.` | **substrate section, kept** | its footer obligation and rationale (it was already a `class=substrate` `##`), minus §19.1–§19.5, plus one pointer line |
| `## 20.` | plain redirect stub | one pointer line |
| `## 21.` | plain redirect stub | one pointer line |

§17 is the exact case `0044_01`'s retained-substrate-stub rule exists for — a leaf `##` containing
substrate `###`s, which may never be vacated outright because that would orphan them. §19 is its
mirror: a substrate `##` whose `###`s are leaves, so the section simply stays and loses its
subsections.

**Why the numbers are preserved rather than restarted at 1.** An earlier draft of this slice mapped
`n − 15` and published a mapping table. That is now **rejected**, on `0044_01`'s ground: the two
bundled executables cite `§17.5`, `§18.2`, `§19.4`, `§20.4` and `§21.x` in normative header comments
and are deliberately never edited by this epic, so a citation must keep meaning the same content. It
is also strictly less error-prone here — with no renumbering, every internal cross-reference among the
moved sections is preserved byte-identically, and the `§3.2` collision the `n − 15` mapping created
(the substrate's `phase` enumeration versus a renumbered `tool_class` sub-table) does not exist.

Each of the new skill's headings still ends with a provenance note naming `ptp-telemetry` as where it
came from — not to carry a mapping, since there is none, but so a reader who finds the section in the
new file knows the split happened and where the substrate it cites lives.

### 2.2 Outbound — what §16–§21 cite

§§16–21 reference, by number, twenty-one sections of the substrate: `§1`, `§2`, `§3`, `§3.2`, `§4`, `§5`,
`§6.2`, `§8`, `§9.7`, `§10.1`, `§10.2`, `§10.4`, `§10.5`, `§10.6`, `§11`, `§11.4`, `§12`, `§12.1`,
`§12.2`, plus `§22` and `§23` — and, now that `0044_01` has drawn the boundary, `§17.0`, `§17.1`,
`§17.2` and `§19`, which the moved prose leans on constantly and which are substrate.

**Eight sibling slices are re-homing those sections right now.** A number transcribed into the new
skill would be correct at apply time and wrong by the end of the epic — the worst kind of stale
reference, because it *looks* resolvable.

**Closure: outbound references leave by anchor, never by number.** `0044_01`'s LR-3 makes the anchor the cross-file citation form, so where the target carries
one the citation is `` `ptp-telemetry` [anchor-id] ``: `§17.0` → `` [banned-subtraction] ``, `§17.1` →
`` [aggregate-work-time] ``, `§17.2` → `` [elapsed-wall-time] ``, `§19` →
`` [data-quality-footer-obligation] ``, `§1` → `` [config-resolution] ``, `§9.7` →
`` [receiver-two-appends] ``, `§10.4` → `` [otel-attribute-mapping] ``, `§10.6` →
`` [tool-class-mapping] ``, `§11` → `` [ledger-join] ``, `§12.1` → `` [raw-store-immutability] ``,
`§12.2` → `` [export-scope] ``, `§8` → `` [status-methodology] ``, `§23` → `` [analyze-methodology] ``,
and so on through `0044_01`'s registry.

`§23` is worth naming separately: it is cited as `` `ptp-telemetry` [analyze-methodology] ``, **not**
as `ptp-telemetry-analyze`. §23 is still in the monolith when this slice applies — `0044_07` extracts
it, and this slice depends on `0044_01` alone — so naming a skill that may not exist yet would be a
forward reference that *looks* resolvable, the precise failure mode the by-anchor rule exists to
avoid. `0044_07` repoints it when it extracts §23, exactly as this slice repoints the citations of
what it extracts.

Five cited targets carry **no** anchor — `§3.2` (the `phase` enumeration), `§10.1`, `§10.2`, `§10.5`,
`§11.4` — because `0044_01` anchored a `###` only where it had a citer at the time, and these acquire
their first cross-file citer **here**. `0044_01`'s own criterion (b) — *"it is cited by anchor from
another file"* — is therefore satisfied by this slice, and LR-3 admits no by-title alternative for a
cross-file citation. **So this slice adds the five missing sentinels and their registry rows**, rather
than inventing a second citation form the leaf reference contract does not define.

An earlier draft cited them by title instead, to avoid touching §§1–15. That was the wrong trade: it
would have created five cross-file dependencies with no grepable handle, defeating LR-4's purpose (a
substrate change finding its dependents by grepping the anchor id) for exactly the sections most
likely to move next. The edit is five comment lines and five table rows, purely additive, in a file
this slice already edits; §3, §10 and §11 are substrate and no sibling extracts them, so the collision
risk is the same as the `## 0` registry edit the bijection rule already forces.

**Idempotence, since siblings may need the same anchors.** `0044_02`–`0044_07` cite some of these
subsections too and may add the same sentinel concurrently. The sentinel is keyed by `id`, so the
merge rule is "one sentinel per id" — if the id is already present with the same class, leave it and
add no second. The ids are named in `tasks.md` so two slices cannot pick different ones for the same
target.

The rule is stated **in the new skill's own header**, above a LR-4 *Substrate dependencies* list
naming every anchor the skill relies on, so a future editor inherits both — and a substrate change can
find its dependents by grepping the anchor id. It is enforced
by a grep: every `§N` in the new skill is one of **its own** — `§16`, `§17`/`§17.3`–`§17.7`, `§18`,
`§19`/`§19.1`–`§19.5`, `§20`, `§21` — or a
`skills/ptp-change-selector/SKILL.md` citation (a file this slice does not touch — `0044_01` edited
it once, to add the `[report-selector-delegation]` citation, and its **own** section numbers are not
in this epic's scope). In particular `§17.0`, `§17.1`, `§17.2`, `§19.0` and any `§1`–`§15`, `§22` or
`§23` are all defects: those are substrate or sibling material and are cited by anchor.

**One collision the preserved numbering avoids.** The substrate's `§3.2` is the `phase` enumeration
and the moved `§18.2` is the `tool_class` sub-table; under the rejected `n − 15` mapping the latter
would have become `§3.2` and a mechanical pass could silently conflate them. With numbering preserved
the two never share a number, and `§3.2` is cited by the anchor this slice gives it.

---

## 3. The edit grammar — what "verbatim" means

"Move it verbatim" is unfalsifiable without an exception list, and the exceptions are unavoidable
(outbound references must retarget; substrate restatements must become citations; "this skill" must
rebind). So the permitted classes are enumerated
exhaustively, and **anything outside them — and outside the two recorded exceptions named at the end
of this section — is a defect**:

1. **Outbound retargeting** — to the substrate anchor, always; where a target had none, this slice
   adds the anchor and its registry row first (§2.2 above) rather than falling back to a title. The
   number is dropped. **No section or subsection is
   renumbered**, so there is no internal-renumbering class at all: cross-references *between* the
   moved sections are preserved byte-identically.
2. **Substrate citation in place of restatement** — §19's shared rationale is cited from the
   substrate obligation rather than restated (§4 below), and the same for every place the moved prose
   restated or led into §17.0's banned subtraction or §17.1/§17.2's two figures, which stay behind.
   This is LR-1, and it is the class that does the most work in this slice.
3. **Two new parent headings** — the new skill needs a `## 17.` and a `## 19.` to hold §17.3–§17.7 and
   §19.1–§19.5, because those subsections' pre-split parents are substrate content that stays. Both
   are new prose titled for what they actually hold, each stating that its substrate siblings live in
   `ptp-telemetry` and naming their anchors.
4. **Scope-word rebinding** — "this skill", "§16–§21", "elsewhere in this skill" rebind to the new
   file. The visible instance is §21's title, *"Retention — the one deletion in this skill"* →
   *"…the one deletion in the telemetry contract"*, which is both true after the split (nothing else
   in the contract deletes; `export`'s staged replace-rename of a materialized view was never counted
   as a deletion) and unambiguous.

**Reference retargeting is not a methodology change.** This is the line the slice's OUT-of-scope
boundary runs along, and it needs stating because one retarget is inside the footer, which is
explicitly OUT of scope to change. §19.3's configuration-state input asks whether *"the installed
`skills/ptp-telemetry/SKILL.md` carries a Codex telemetry contract"*. After the split, the same
question is asked of the substrate skill **by name**. The predicate, the two-independent-inputs
design, all seven table rows, and every verdict string are untouched. What changed is the file the
question points at — which is a retarget, and if it were *not* performed the rule would become
factually wrong the moment `0044_09` renames anything.

**One growth, recorded.** The never-say-read-only rule enumerates the surfaces the prohibition binds
— *"not in this skill, not in `commands/telemetry.md`, not in the spec, not in the README"* — and it
does so at **two** sites, not one: §20.1 (the canonical statement) and §16's opening paragraph, which
carries the same four-surface list. `commands/telemetry-report.md` is added to **both** lists; adding
it to only one would leave the moved §16 telling a reader the prohibition does not bind the very
command this slice creates, in the one area the slice most cares about. This **adds a surface to an
existing rule**; it does not change the rule. It is called out here because it is the only place the
moved prose grows, and a reviewer diffing against the pre-split text will see it at both sites.

**One correction, recorded.** §16's opening says the report is a read-and-render pass "plus the
bounded retention deletion of **§17**" — but retention is §21, not §17. It is a pre-existing
mis-citation. The move fixes it to `§21` — which, numbering being preserved, is the same number it
should always have carried — and `tasks.md` records the fix, so it reads as deliberate
rather than as a transcription slip. Leaving it uncorrected would mean transcribing a known error into
a fresh file, and it would be actively misleading now that §17 is substrate and holds nothing about
retention.

---

## 4. The footer — instantiated, not duplicated

`0044_01` classifies §19 itself — the **obligation** that a rendering subcommand's data-quality footer
is mandatory and
never suppressed, together with its rationale (*a report that silently hides a broken join converts
"I have no data" into "I have wrong conclusions", which is worse than no report at all*) — as
substrate, under the anchor `data-quality-footer-obligation`, while §19.1–§19.5 are
`class=leaf owner=report`. That
rationale is shared with `analyze`'s footer, which is why it belongs in the substrate; §19's heading
therefore never leaves the monolith, and only its five item subsections move.

This skill's §19 is consequently a **new parent heading** over the moved §19.1–§19.5 that **cites**
`` `ptp-telemetry` [data-quality-footer-obligation] `` and keeps only what is report-specific.

The line is finer than it looks, and worth drawing precisely: *"every report ends with this footer,
never omitted, shortened, or suppressed"* is **the obligation itself in narrower words**, so under
LR-1 it is cited, not re-asserted. What survives is the obligation's *application* — the three cases a
reader might expect to be exceptions and are not, and the rule about where the items appear:

- the *not on an empty store, not on a clean store, not when every item is nil* enumeration, written
  as consequences of the cited obligation rather than as a fresh statement of it;
- the *every item appears in the footer itself* rule, so a reader of the footer alone sees every
  caveat;
- the five items — the store-wide unattributed count with its **may**-never-**are** distinction; the
  unclosed run count with its exclude-the-run-never-its-spans rule; the Codex line's two independent
  inputs and **seven-row** verdict table; the wall-time sources, uncovered share, and the three
  graph-repair counts **printed even as `0`** with the single omission case; and the two review-loop
  flags.

Task 1 **gates** on the obligation existing. If `0044_01` has not landed the slice **STOPs** rather
than duplicating the rationale — a duplicated obligation is precisely the failure the instantiation
design exists to prevent, and it would be invisible in review because both copies would read
correctly.

The same instantiate-don't-duplicate treatment applies to `telemetry.retentionDays`: the **key**, its
default of 30, and its forgiving layered reader stay in the substrate and are cited; the report skill
**uses** the resolved value in the cutoff arithmetic and in the misconfigured-value rule. Verified by
a grep that the layered reader is not reproduced.

---

## 5. Two front doors, one methodology

```
commands/telemetry-report.md ─┐   $ARGUMENTS, verbatim, unparsed
                              ├──► Skill: ptp-telemetry-report
commands/telemetry.md Step 2 ─┘   the rest of $ARGUMENTS, verbatim, unparsed
                                        │
                                        └─► §16.2 strips the literal `write`
                                                │
                                                └─► ptp-change-selector, which never sees `write`
```

**Neither front door parses anything.** That is the whole anti-drift mechanism, and it is structural
rather than promised: to make the two front doors disagree, someone would have to deliberately add a
parser to a wrapper. The `write` strip has to stay inside the skill anyway — the invariant is that the
selector never receives a token it does not define, and duplicating the strip into two wrappers would
create two places for it to be got wrong in opposite directions (a mis-parse one way loses the report;
the other way writes a file the user did not ask for).

**Why the router keeps its `report` arm.** Removing it would break `skills/ptp-change-selector/SKILL.md`
§Role B (which names `telemetry report` as a set-capable consumer), break every README example, and
break user muscle memory — for no gain, since the arm is one sentence. Keeping it is also what lets
this slice avoid editing the selector skill at all.

**Router editing discipline.** Step 2 is already the `report` step and is modified **in place**; no
step is added, removed, or renumbered. Seven arm rewires land in this file across the epic, so
numbering stability is what keeps them from fighting. Step 1's dispatch sentence is amended for the
`report` arm only; the report-owned hard rules keep their canonical posture sentence verbatim (the
router renders text about `report` and must not call it read-only) with their rationale cut to a
citation.

**What the new command must state that the router already did.** `/ptp:telemetry-report` invoked
directly no longer sits under `/ptp:telemetry`'s blanket exemptions, so the new command file states
them itself: no branch guard, no `openspec validate`, no git write, no `ptp-run-at-model`, and no
auto-start preamble. Omitting this is a real edge case — it is what keeps a report from starting a
receiver process.

---

## 6. The monolith's `## Hard rules`

**The monolith's `## Hard rules` is not touched by this slice.** `0044_01` puts it **outside** the
substrate/leaf partition and names its owner: *"the file's normative tail … re-partitioned by
`0044_09`, not by any single leaf slice"*, and *"`## Purpose` and `## Hard rules` … SHALL NOT be
carried away by any leaf extraction."* An earlier draft had this slice excise "its" six bullets; that
is a per-slice re-partitioning of a section reserved for one reconciliation, and — with nine slices
each claiming bullets from one list — a nine-way collision besides. It is the same situation as the
frontmatter `description`, and it gets the same answer: leave it, and let `0044_09` do it once,
knowing what actually left.

The new skill nonetheless states its **own** `## Hard rules`, which is new prose in a new file rather
than an excision. Which rules belong there is still the question the classification answers, and
getting it wrong would put a substrate rule in a leaf:

| Rule | Subject | In the new skill's `## Hard rules`? |
|---|---|---|
| No field is ever derived by subtraction | §17.0 (`banned-subtraction`) | **No — substrate.** Cited by anchor; `analyze` inherits it. |
| Wall time is a union, never a sum, never a critical path | §17.2 (`elapsed-wall-time`) | **No — substrate.** Cited by anchor. |
| `concurrency_factor` is never a count of agents and is stated undefined rather than printed | §17.3 (`report-concurrency-factor`) | **Yes — leaf.** |
| Derived-files-only input, `_unattributed/spans.csv` reaching the footer count alone | §17.4 | **Yes — leaf.** |
| The data-quality footer is mandatory | §19 (`data-quality-footer-obligation`) | **No — substrate.** Cited by anchor. |
| The posture, with its `write` and never-"read-only" clauses | §20 | **Yes — leaf.** |
| `raw/`-only / reported-epic-only / `report`-only pruning | §21 | **Yes — leaf.** |

So **four rules** are stated in the new skill, **plus a fifth of the split's own**:
*two front doors, one methodology*, recording that neither front door parses the `write` keyword and
that the strip happens in §16.2 before `ptp-change-selector` sees the argument. That fifth bullet is
the one thing in the new skill with no
pre-split counterpart, and it is recorded here so a reviewer does not read it as an unexplained
extra. It states no methodology — only the structural fact the split creates,
which is the same fact the spec's two-front-doors requirement carries.

Note the asymmetry this produces, deliberately: the monolith's tail still carries `report` bullets
about material that now lives elsewhere, and will until `0044_09`. That is an interim redundancy, not
a contradiction — the bullets remain true statements about how `report` behaves — and it is strictly
preferable to nine slices editing one list. What the new skill must **not** do is restate the three
substrate-owned rules; it cites their anchors, so no substrate rule acquires a second copy even
temporarily.

---

## 7. Spec strategy: ADDED only

No existing requirement in `openspec/specs/telemetry/spec.md` becomes false, because every report
requirement is behavioural and behaviour is unchanged. Two were checked specifically:

- *"The report creates and modifies no file, and deletes only aged raw files"* says the prohibition on
  "read-only" binds *"not in this specification, not in the skill, and not in the README"*. "The skill"
  is now under-specified rather than false; an ADDED requirement resolves it by binding the
  prohibition to **every** file that mentions `report`, naming the new skill and command.
- *"Retention prunes only the raw store and only during report"* says the calendar-date basis *"SHALL
  be stated once in `skills/ptp-telemetry/SKILL.md` and both SHALL read it from there."* That stays
  true: the basis stays in the substrate and the pruner — now in a different skill — reads it from
  there by reference, which an ADDED requirement states explicitly.

MODIFY was rejected for a second reason beyond necessity: a MODIFIED requirement must reproduce its
full text, and eight siblings are editing the same capability concurrently. ADDED-only deltas cannot
collide.

---

## 8. Cross-slice seams, stated rather than discovered

| Seam | Handling |
|---|---|
| `0044_07` moves §23, which cites `§17.4`, `§19`, `§20.1`, `§21` | `§19` never moves (substrate); `§17.4`, `§20.1` and `§21` keep their numbers in `ptp-telemetry-report`, and the retained stubs name that file. `0044_09` may tidy; nothing breaks meanwhile. |
| The monolith's frontmatter `description` still claims the report layer | Deliberately left to `0044_09`. Nine slices editing one string is a nine-way collision; the stubs keep readers correctly routed in the interim. |
| Sibling slices re-home the substrate sections this skill cites | Closed by the anchor rule, and for the five formerly unanchored targets by the anchors this slice adds (§2.2). An anchor id is stable for the life of the plugin, so a re-homed section carries it along. |
| Five cited substrate subsections had no anchor (§3.2, §10.1, §10.2, §10.5, §11.4) | This slice adds their sentinels and registry rows — `0044_01`'s criterion (b) is met the moment this slice cites them cross-file, and LR-3 admits no by-title alternative. Merge rule: one sentinel per id. |
| `0044_01` repointed external citations at report-owned anchors (`commands/telemetry.md:31` → `[report-methodology]`, `ptp-config:469,635` → `[retention]`, `ptp-change-selector:136` → `[report-selector-delegation]`) | This slice carries the travelling anchor ids, unchanged, into the new skill — `0044_01`'s stated obligation on the extracting slice — **and corrects the four citing sentences' skill name to `ptp-telemetry-report`** (Task 10b). An anchor is a *sentinel-backed* handle, so once the sentinel moves, a sentence naming `ptp-telemetry` no longer names the file defining the id; leaving that to `0044_09` would ship a stranded citation in the interim. The retained stubs still name the ids they gave up, but as a reading aid, not as the resolution mechanism. Each edit is one skill name; nothing else in either file is touched. |
| `0044_01` requires every `##` in the numbered body to be anchored, and the `## 0` registry to be in exact bijection with the sentinels | A redirect stub is a heading with no sentinel unless one is added, and the begin-only rule would fold it into the **preceding** region (§16 into §15's, §18 into §17's, §20–§21 into §19's). So each stub takes a new `class=substrate` `*-stub` sentinel and a registry row, the eight departed rows are deleted, and `report-headline-numbers`' row is reclassified `substrate`. §0 is substrate, and editing it is required rather than optional: it *is* the registry. |
| `0044_09` owns README, version history, and both manifests | Not touched here. The manifests enumerate no commands or skills (verified), so the new command needs no registration. |
| A sibling leaf might number its own skill from 1 | `0044_01`'s frozen-numbering rule binds every leaf equally, so none may; if one tries, this slice is unaffected — it depends on no sibling's numbering. |

## 9. Assumptions

Recorded because `/ptp:plan` runs autonomously and these were resolved rather than asked:

1. `0044_01` leaves the substrate at `skills/ptp-telemetry/SKILL.md` under the name `ptp-telemetry`. A
   rename becomes a name substitution in one file, not a re-derivation, because references are by
   name + anchor.
2. `0044_01` has landed: its anchor sentinels, its registry, its frozen-numbering rule, its
   retained-substrate-stub rule, and its footer obligation all exist and are citable. Task 1 gates and
   STOPs otherwise — the boundary this slice cuts along is `0044_01`'s, not one this slice may infer.
3. The substrate keeps the receiver's calendar-date basis for raw filenames.
4. An extracted leaf **preserves** its section numbering, per `0044_01`. This slice's sections are
   therefore §16, §17.3–§17.7, §18, §19.1–§19.5, §20 and §21, at those numbers.
5. The monolith's frontmatter `description` is `0044_09`'s.
6. `skills/ptp-change-selector/SKILL.md`'s §Role B content and its section numbering need no edit,
   because `/ptp:telemetry report` still exists. The one change it does receive is the skill name in
   the `[report-selector-delegation]` citation `0044_01` added there, since that anchor travels into
   the new skill (Task 10b.2).
7. No README, version-history, or manifest edit belongs to this slice.
8. Spec deltas are ADDED only.
