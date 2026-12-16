# Design — 0044_06_telemetry-export-leaf

`proposal.md > Design` is the summary. This is the substance: the exact file structure, the
clause-level move map, the two invariants that constrain every edit, and the wiring.

---

## 1. File structure

| Path | Action | Responsibility after this slice |
|---|---|---|
| `skills/ptp-telemetry-export/SKILL.md` | **create** | The single source of truth for `export`: what it accepts, what it produces, how it orders rows, how it tolerates torn lines, when it refuses, and how it is run. Cites the substrate and delegates derivation to the sink. |
| `commands/telemetry-export.md` | **create** | The `/ptp:telemetry-export` front door. Frontmatter, framing, `## Steps` (invoke → STOP), `## Hard rules`. Restates no methodology. |
| `commands/telemetry.md` | **modify** | Unchanged except one `export`-specific sub-bullet under step 1 routing to the new skill. |
| `skills/ptp-telemetry/SKILL.md` | **modify** | `## 12. export` retained as a **substrate stub**: heading and number kept, §12.1 verbatim beneath it, plus a **single** pointer line (no provenance map). The `## 0` registry drops the two departing anchor rows and reclasses `export-methodology` to `substrate`. Two substrate→leaf pointers converted: §14.7's `§12.5` (line 1452) and §12.1's `§12.3`. Frontmatter `description` **unchanged** — `0044_01` reserves it for `0044_09`. Nothing else. |
| `scripts/ptp-otel-sink.js` | **untouched** | Still performs the derivation. Its `§12.x` comments keep resolving via the stub. |
| `scripts/ptp-telemetry-analyze.js` | **untouched** | Same. |
| `README.md` | **untouched** | `0044_09`'s. |

## 2. Two invariants every edit is checked against

**I1 — Exactly one authority.** For each clause of §12.2–§12.6, after this slice
`skills/ptp-telemetry-export/SKILL.md` is its **only authoritative statement**: the clause's reasoning,
its conditions, and its exact obligations live there and are not restated anywhere else. Losing a
clause and duplicating a clause are both failures; the verification greps test both directions,
against `skills/ptp-telemetry/SKILL.md`.

I1 is about *authority*, not about word occurrence, and two things it does **not** forbid are things
this slice deliberately produces. `commands/telemetry-export.md`'s `## Hard rules` names the
command-surface prohibitions (no flag, no argument, no selector; refuses while a receiver is live and
stops nothing), and `commands/telemetry.md`'s four existing `export` hard rules stay untouched. Both
are one-line command-surface restatements that route and constrain the *invocation*; neither states
the methodology — no ordering rule, no torn-line rule, no probe sequence, no refusal-message
construction — and the command file says explicitly that the contract is not restated there. This is
the same pattern every other ptp command file follows against its skill. What I1 forbids is a second
copy of the *contract*: `skills/ptp-telemetry/SKILL.md` retaining a paragraph of §12.2–§12.6, or the
command file reproducing the skill's reasoning rather than pointing at it.

**I2 — Every `§12.x` citation resolves in ≤ 1 hop.** Twenty-two citations exist outside §12 — nine in
`scripts/ptp-otel-sink.js`, three in `scripts/ptp-telemetry-analyze.js`, and ten line-level ones
inside monolith sections (§9, §14, §16, §21, §23, and the Hard rules block). All but one are left
unedited: the scripts are out of scope, and §16/§21/§23 are sibling-owned leaves while the Hard rules
block is `0044_09`'s — all conflict surface. So resolvability comes from the destination side: the
`## 12. export` stub survives as a heading naming the new skill, and **the new skill keeps the section
numbers**, so a `§12.4` citation reaches the stub, the stub names the new home, and `§12.4` there is
still the torn-line contract. `0044_01` requires exactly this: "the extracted skill SHALL preserve the
leaf's subsection numbering, so that a `§N` or `§N.M` citation made before the extraction still
resolves afterwards." Preserved numbering *is* the map, which is why the stub needs no table — and
`0044_01` allows it none, permitting the retained stub "a single added line pointing at the extracted
leaf skill" and nothing else of the section.

Two sites **are** edited, both because `0044_01` assigns the edit to the extracting slice rather than
leaving it discretionary. Its leaf reference contract states that a substrate→leaf pointer keeps the
`§N` form inside the monolith and "is converted to the anchor form by the change that extracts its
target," and permits such a pointer "only where the cited target carries a registered anchor":

- **`skills/ptp-telemetry/SKILL.md:1452`** — §14.7's `(§12.5)`. §9 and §14 are **substrate** under
  `0044_01`, not sibling-owned, so this is one line inside a section no sibling slice rewrites.
  Converted to `export-requires-receiver-stopped`, an anchor `0044_01` already registered.
- **§12.1's closing `§12.3`** — see §4. Its target has no registered anchor, so this slice mints
  `export-determinism` in the new skill and cites that.

§9.6's `(§12.1)` at line 683 and the `§12.1` citations at lines 1703, 2335, and 3382 are deliberately
**not** converted: §12.1 is substrate and stays in this file at this number, so their `§N` form
remains correct and the pointers are no longer cross-boundary.

I2 is what rejects "delete §12 outright."

**I3 — The leaf reference contract is honored.** `0044_01` binds every extracted leaf: it opens with
a *Substrate dependencies* list naming the anchors it relies on (LR-4); it cites substrate by anchor
id rather than restating it (LR-1, LR-3); it introduces no new licensed duplication (LR-2); and it
carries the anchor ids `0044_01` registered on the sections it takes — `export-scope` (§12.2) and
`export-requires-receiver-stopped` (§12.5) — into the new file unchanged, so citers of those anchors
survive the move.

**I4 — The registry↔sentinel bijection holds in both files.** `0044_01` requires its `## 0` registry
to be "in exact bijection with the sentinels — every id appearing once in each." Carrying two
sentinels out of the monolith breaks that the moment this slice lands unless their rows leave too. So
this slice removes the `export-scope` and `export-requires-receiver-stopped` rows from the monolith's
registry and reclasses `export-methodology` from `leaf owner=export` to `substrate` (matching the
flipped sentinel on the retained stub), and the new skill opens its own registry listing exactly the
three anchors it hosts: `export-scope`, `export-determinism`, `export-requires-receiver-stopped`.
`0044_01` states the invariant but names no owner for maintaining it across an extraction; only the
extracting slice is positioned to, so this slice does it and the spec delta generalizes the obligation
to the seven leaves that follow.

## 3. The clause-level move map

Source: `skills/ptp-telemetry/SKILL.md` lines 1023–1185.

| Source | Destination | Clauses that must survive verbatim in meaning |
|---|---|---|
| §12.1 (1025–1052) | **stays put**, per §4 — verbatim, at its own number, under the retained `## 12` heading; never the export skill | raw store append-only/immutable/single-writer; no `record_id`/supersession/dedup/last-entry-wins; at-least-once delivery and preserved multiplicity; the `(trace_id, span_id)` capability note and its id-less-events limit. Its one `§12.3` reference is repointed at the export skill's `## 2` (§4). |
| §12.2 (1054–1077) | retained `## 12.2 One command, no flag, no selector` — carrying anchor id `export-scope` | no flag, no argument; `export --rebuild` and `export <selector>` rejected with a message, no CSV modified; the "why global" impossibility (shared `_unattributed/spans.csv` needs every raw store and every ledger); the four inputs and the outputs; the complete partition judged by where a record **now** resolves, not by its source directory; re-attribution as a CSV-level outcome only; no attribution-preserving form |
| §12.3 (1079–1107) | retained `## 12.3 Determinism` — carrying the newly minted anchor id `export-determinism` | the total ordering `start_ts` → `span_id` → `trace_id` → serialized row, empty before non-empty, one comparison rule, and *why* a partial ordering breaks byte-identity silently; "an unchanged store" needing no qualification; unique temp file in the same directory + one replace-if-exists rename; directory order compared on the directory key alone and why; the store-policy write, its position after the read-and-refuse gates, and that both halves swallow their own errors |
| §12.4 (1109–1119) | retained `## 12.4 Torn lines` | trailing incomplete/unparseable line skipped; malformed interior line skipped **and counted**; unrecognized entry kind skipped; the honest statement that nothing ever repairs a torn entry — unrecoverable loss bounded to one record — and the fresh-line rule that stops it spreading |
| §12.5 (1121–1166) | retained `## 12.5 It refuses while the receiver is live` — carrying anchor id `export-requires-receiver-stopped` | probe before reading or writing anything; refuse non-fatally, one line naming `/ptp:telemetry stop`, no `spans.csv`, no temp file, **stops nothing**; the looser-than-`start` match rule (no launch token) and the deleted-lockfile case that forces it; a non-ptp listener or a ptp receiver reporting a different root does not block; both the configured port and the lockfile-recorded port, on both probes; the recorded residual limit; check-at-an-instant framing; stage-everything → probe once → rename all, and why per-rename probing cannot keep the promise; abort deletes every temp file and leaves every `spans.csv` untouched; the honest residual window and why no telemetry is lost; the four things deliberately not built; the `stop` → `export` recovery order with its no-funnel-command-between precondition and the `telemetry.mode=off` guarantee |
| §12.6 (1168–1184) | retained `## 12.6 Running it` | the `node <plugin>/scripts/ptp-otel-sink.js export --repo <repo root>` invocation; one JSON object with `action` ∈ `exported`/`refused`/`aborted`/`noop`/`failed`; relay the message verbatim and stop, never "fix" a refusal by stopping the receiver; `failed` vs the two receiver-driven outcomes, and the staging-failure vs publish-failure distinction; neither leaves a temp file, neither touches `raw/` |

Three sections in the new skill are **new prose about old facts**, not new contract:

- `## Purpose` — `export` as a rare, user-initiated repair-and-reconcile operation no pipeline command
  reaches, plus the explicit delegation statement (substrate contracts cited, derivation delegated).
- `## Substrate dependencies` — the LR-4 list of substrate anchors this leaf relies on (§6).
- `## Anchor registry` — the three anchors this file hosts, in bijection with its sentinels (I4).

There is **no** `## Section provenance` map. An earlier draft carried one because the sections were to
be renumbered `§1`–`§5`; with the numbers preserved the map has nothing to say that the headings do
not, and `0044_01`'s LR-3 would in any case make a table of bare cross-file `§12.x` tokens the wrong
citation form.

## 4. §12.1 — retained in place, unconditionally

§12.1's contract binds the **receiver** first (it is the only writer) and `export` second, so it is
substrate material, not leaf material. Earlier drafts of this slice treated its destination as an
open question and carried a two-branch fallback keyed on whether "the substrate skill" already stated
each of its four clauses. `0044_01` has since converged and settles it, in a way that removes the
branch entirely:

**`0044_01` creates no separate substrate file.** It classifies §12.1 `class=substrate` **in place**,
inside `skills/ptp-telemetry/SKILL.md`, by adding an anchor sentinel above the existing heading. The
substrate document *is* the monolith. So "does the substrate skill already state the clause outside
§12" was a question about a file that does not and will not exist, and both of its branches were
wrong: the drop branch would delete the clauses from their only home, and the retain branch would
relocate §12.1 to a new top-level section — renumbering it, which `0044_01`'s frozen-numbering rule
forbids outright and which would strand the four in-repo `§12.1` citations (`SKILL.md:683`, `1703`,
`2335`, `3382`).

The correct disposition is a single unconditional rule, and it is `0044_01`'s own **retained-stub
rule**: a leaf `##` that contains a substrate `###` is never vacated — its heading and number are
retained as a substrate stub carrying that subsection plus a pointer to the extracted skill, with
*"the subsection's anchor id and `§N` citations … unchanged"*. Applied here:

```
## 12. export                     ← heading and number RETAINED; sentinel flipped to class=substrate
  one pointer line                ← names ptp-telemetry-export / /ptp:telemetry-export; nothing else
### 12.1 The raw store's ...      ← VERBATIM, same number, anchor id raw-store-immutability untouched
```

No provenance map: `0044_01` allows the retained stub "a single added line pointing at the extracted
leaf skill" and says "nothing else of the section stays," and preserved numbering in the new skill
already delivers what a map would have.

§12.1 is therefore **never renumbered, never retitled, never moved, never copied into
`skills/ptp-telemetry-export/SKILL.md`, and never deleted.** Copying it into the export skill would
make that skill a second authority on the receiver's write path; deleting it is the one irreversible
branch. Retention in place satisfies I1 (exactly one copy, per clause, in the document that owns it)
and I2 (`§12.1` resolves with **zero** hops, being still at §12.1).

**`0044_01` is a precondition, not a branch.** An earlier draft carried a landed/not-landed fork so
this slice could apply either way. That fork is removed. Every mechanism this slice now depends on —
carried anchor sentinels, anchor-form citations, registry maintenance, the retained-stub form,
preserved numbering — is defined by `0044_01`, and the not-landed branch would have to degrade all of
them at once, producing a leaf that violates the leaf reference contract it declares a dependency on.
A degraded artifact that looks finished is worse than a stop.

The gate is **id-specific, not presence-based**. "Does the file contain any anchor sentinel" would
pass on a partial or abandoned application of `0044_01` and then fail deep inside this slice's edits,
with the monolith already half-rewritten. So apply checks for each of the **14 distinct** ids it
actually consumes — the four it edits or moves (`export-methodology`, `raw-store-immutability`,
`export-scope`, `export-requires-receiver-stopped`) and the eleven it cites (§6's table), with
`raw-store-immutability` in both groups — plus the presence of `## 0`
and its registry. Any absence **STOPs**, naming the missing ids and `0044_01` as the unmet dependency,
before a single file is written.

**§12.1's own outbound reference.** §12.1 closes with "…§12.3's total ordering orders non-identical
rows just as stably." Once §12.3 moves, that is a substrate→leaf reference across files. It is
non-normative — §12.1's contract holds without it, the clause merely explains why at-least-once
duplicates do not disturb determinism — but `0044_01` permits a substrate→leaf pointer "only where the
cited target carries a registered anchor," and §12.3 has none: `0044_01`'s registry anchors §12.1,
§12.2, and §12.5 but not §12.3, because at audit time nothing cited it across a boundary.

So this slice **mints** `export-determinism` on the new skill's §12.3 and repoints the aside at
`` `ptp-telemetry-export` [export-determinism] ``. Minting it in the *new* skill rather than amending
`0044_01`'s registry is what keeps the edit in scope: the monolith's registry is `0044_01`'s and this
slice only removes rows for anchors that leave, while the new file's registry is this slice's own.
This is the one edge `0044_01`'s substrate→leaf audit could not have listed — §12.1 was still
leaf-classified when that audit ran, so the reference was leaf→leaf then, and it becomes
cross-boundary only because of the promotion.

## 5. Wiring — the two entry points

```
/ptp:telemetry-export ──────────────► commands/telemetry-export.md ──┐
                                                                     ├─► skills/ptp-telemetry-export/SKILL.md
/ptp:telemetry export ─► commands/telemetry.md (step 1, export arm) ─┘            │
                                                                                  ├─► cites by anchor: [raw-store-immutability], [span-record],
                                                                                  │                    [otel-attribute-mapping], [tool-class-mapping],
                                                                                  │                    [single-source-mapping-rule], [ledger-join], [store-layout]
                                                                                  └─► delegates: node scripts/ptp-otel-sink.js export --repo <root>
```

Both paths reach the same skill, so there is exactly one place where `export`'s behavior is stated and
the two front doors cannot drift. The router arm keeps working because it is rewired, not removed —
`0044_09` decides the router's final shape, not this slice.

**Order of operations inside the skill is unchanged from §12** and is load-bearing: identity probe →
read every raw store and every ledger → store-policy write → stage every CSV to a temp file → **one**
identity probe → rename all. Nothing in this slice reorders it; the skill states it and the sink
implements it.

## 6. The forward-reference rule

During a concurrent nine-slice epic, a citation to a sibling's *file* is a citation to something that
may not exist at apply time. The new skill therefore:

- names **`/ptp:telemetry stop`** — a command, valid before and after the epic — and never
  `skills/ptp-telemetry-stop/SKILL.md`;
- cites substrate contracts by **anchor id + the substrate skill's name**, in `0044_01`'s registered
  form `` `ptp-telemetry` [anchor-id] ``, and never by section number. `0044_01`'s leaf reference
  contract requires exactly this of an extracted leaf, and anchor ids exist precisely so a leaf need
  not know the substrate's numbering. The ids this skill relies on are already registered and stable
  for the life of the plugin:

  The list below is derived from the cross-references the moved text actually makes — §2.1, §9.6,
  §9.7, §14.4 and §15 — plus the contracts §12's prose leans on without an `§N` token. LR-4 requires
  it to be complete, so the first five rows are not optional: each replaces a specific `§N` citation
  that becomes cross-file at extraction.

  | Contract the export skill leans on | Cited today as | Anchor id |
  |---|---|---|
  | Per-epic store layout and the store-policy write | `§2.1` | `store-layout` |
  | The raw entry envelope and its unrecognized-kind skip | `§9.6` | `otlp-receiver` |
  | The fresh-line rule that bounds a torn write | `§9.7` | `receiver-two-appends` |
  | The receiver write-path / lockfile self-heal the refusal races | `§14.4` | `lockfile-self-heal` |
  | The preamble that restarts the receiver, in the recovery sequence | `§15` | `auto-start-preamble` |
  | The raw store is append-only, immutable, single-writer | — | `raw-store-immutability` |
  | The span record and its 26-column CSV schema | — | `span-record` |
  | OTel-attribute → column mapping | — | `otel-attribute-mapping` |
  | `tool_class` mapping | — | `tool-class-mapping` |
  | The single-source rule licensing the sink's one copy of both tables | — | `single-source-mapping-rule` |
  | The ledger join | — | `ledger-join` |

  Note that §9.6, §2.1 and §15 have no subsection anchor of their own in `0044_01`'s registry, so the
  citation names the enclosing section's anchor (`otlp-receiver`, `store-layout`,
  `auto-start-preamble`). That is the registered handle, and it is what LR-3 requires;

  There is **no** contract-name fallback: `0044_01` is a precondition (§4), so the anchors are
  present by the time this slice writes anything;
- cites `scripts/ptp-otel-sink.js` by path, which is unchanged by the whole epic.

The rule cuts the other way too — the monolith's two converted pointers cite **this** skill by anchor
id (`export-requires-receiver-stopped`, `export-determinism`), which is why the new file needs its own
registry (I4) rather than only inherited sentinels.

**LR-4, the *Substrate dependencies* list.** `0044_01` requires every extracted leaf to open with a
list naming the anchors it relies on, so a substrate change can find its dependents by grep. The new
skill therefore carries that list — the table above, in the same order — immediately after
`## Purpose` and before `## Anchor registry`. It is a contract obligation of the substrate, not a
stylistic choice, and it is what makes LR-1 (a leaf never restates a substrate rule) auditable.

## 7. Neither frontmatter is edited — the symmetry is deliberate

- `skills/ptp-telemetry/SKILL.md` frontmatter is **not** edited. An earlier draft removed exactly the
  clause `and the global export that re-derives from it`, on the ground that `description` text is
  what routing reads and a monolith advertising a contract it no longer holds can pull export work
  into the wrong document. The concern stands; the remedy is `0044_09`'s. `0044_01` reserves that
  `description` explicitly — "trimming it belongs to `0044_09`, which will know what actually left" —
  and the identical seven-conflicts-on-one-line argument made for `commands/telemetry.md` below
  applies here with the same force, since all seven leaf slices would each excise their own clause
  from that one line. Nothing operational depends on the delay: `export` routing is decided by the
  step-1 sub-bullet this slice adds, and the retained §12 stub names the new skill outright, so a
  reader or router that lands on the monolith is redirected in one line. The obligation `0044_09`
  inherits — trim all seven clauses in one pass — is recorded in the spec delta, not left implicit.
- `commands/telemetry.md` frontmatter is **not** edited either. Its `export` sentence ("re-derives every
  spans.csv globally and requires the receiver stopped") stays true: the arm still exists and still
  behaves identically. Editing it would add conflict surface for no correctness gain.
  One clause of that frontmatter does become imprecise — the closing "Delegates all methodology to the
  shared `ptp-telemetry` skill", which after the rewire is true of six arms rather than seven. It is
  **deliberately left** to `0044_09_telemetry-router-and-docs`: every one of the seven leaf slices
  falsifies that same single sentence, so seven concurrent slices editing it is seven conflicts on one
  line, and after `0044_09` sweeps it the sentence is rewritten once. Nothing operational depends on
  it — routing for `export` is decided by the step-1 sub-bullet this slice adds, not by the closing
  sentence of a `description` — and the spec delta's "the rewire SHALL be confined to the `export`
  arm" is what forbids widening the edit here.

## 8. Verification approach

There is no test framework in this repository — it ships Markdown skills/commands and two Node
scripts, with no `package.json`. Verification is therefore mechanical and grep-based, and every check
is stated as an exact command in `tasks.md`:

1. **Presence** — a distinctive phrase from each of §12.2–§12.6 appears in the new skill, under a
   heading carrying that same section number.
2. **Absence** — the same phrases do not appear in `skills/ptp-telemetry/SKILL.md`.
3. **Resolvability** — `## 12. export` still exists in the monolith, `### 12.1` still exists beneath
   it with its heading and number unchanged, the stub body is one pointer line naming the new skill,
   and the new skill's headings are numbered `12.2`–`12.6`.
4. **Untouched files** — `git diff --name-only` lists neither script nor `README.md`; both
   frontmatter `description` lines are unchanged.
5. **Router** — `commands/telemetry.md` names `ptp-telemetry-export` exactly in its `export` arm, and
   its six other arms still route to `ptp-telemetry`.
6. **Leaf reference contract** — the new skill has a *Substrate dependencies* list, carries the two
   inherited anchor ids, and contains no restatement of the raw-store, span-record, or mapping-table
   contracts.
7. **Registry bijection (I4)** — in each file, the set of `id=` values in sentinels equals the set of
   ids in that file's registry table, checked both directions.
8. **Pointer conversion** — §14.7 no longer cites `§12.5` by number, and §12.1 no longer cites
   `§12.3` by number, while §9.6's `(§12.1)` is unchanged.
9. `npx -y openspec validate 0044_06_telemetry-export-leaf --strict`.

## 9. Rollback

Every change is additive or a text replacement within four files, on a feature branch, with no data
migration and no executable change. Rollback is `git revert` of the slice's commit: the two new files
disappear, the router arm and §12 return to their prior text, and `export` behaves identically
throughout — because the sink, which actually performs it, was never modified.
