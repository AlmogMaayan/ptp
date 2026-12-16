# 0044_06_telemetry-export-leaf — extract `export` into its own command and skill

## Why

`export`'s complete contract — a global, no-flag re-derivation that refuses while a receiver is live —
is buried at §12 of a 3459-line `ptp-telemetry` skill that also holds config resolution, the ledger,
the OTLP receiver, the report engine, and the analysis engine. Reading or changing `export` means
loading all of it, and every consumer that only wants `export` pays for the rest.

## What Changes

- Add `skills/ptp-telemetry-export/SKILL.md` — the single source of truth for `export`, holding
  today's §12.2–§12.6 (global/no-flag/no-selector, determinism, torn lines, the refuse-while-live
  rule, and how it is run) with no clause lost and no behavior changed, **at their existing section
  numbers**: `0044_01` requires an extracted leaf to preserve the leaf's subsection numbering, so
  `§12.4` in the new skill means what `§12.4` means today.
- Add `commands/telemetry-export.md` — a direct `/ptp:telemetry-export` front door that takes no
  argument and restates no methodology.
- Modify `commands/telemetry.md` — the `export` router arm now invokes `ptp-telemetry-export`.
  `/ptp:telemetry export` keeps working and behaves identically.
- Modify `skills/ptp-telemetry/SKILL.md` — `## 12. export` is **retained as a substrate stub** per
  `0044_01`'s retained-stub rule: the heading and its number stay, §12.1 (the raw store's mutability
  contract, which `0044_01` classifies `substrate`) stays verbatim beneath it at its own number, and
  the rest of the section becomes **a single line** naming the skill the methodology moved to. No
  provenance map: because the new skill preserves §12.2–§12.6's numbering, a `§12.4` citation
  resolves through the one-line pointer with the number still identifying the same content — which is
  exactly the mechanism `0044_01`'s frozen-numbering guarantee is built on.
- Modify `skills/ptp-telemetry/SKILL.md`'s `## 0` anchor registry — remove the two rows for the
  anchors that leave with this leaf (`export-scope`, `export-requires-receiver-stopped`) and reclass
  the `export-methodology` row to `substrate`, so `0044_01`'s registry↔sentinel bijection still holds
  after the extraction.
- Modify two substrate citation lines — `skills/ptp-telemetry/SKILL.md:1452` (§14.7's non-normative
  pointer to §12.5) and §12.1's closing pointer to §12.3 — converting both to the anchor form,
  because `0044_01` makes converting a substrate→leaf pointer the duty of the slice that extracts its
  target.
- Add three spec requirements to the `telemetry` capability describing the new documentation home,
  the two equivalent entry points, and the citation-resolvability obligation.
- **Leave `skills/ptp-telemetry/SKILL.md`'s frontmatter `description` alone.** `0044_01` assigns
  trimming it to `0044_09`, "which will know what actually left"; seven leaf slices each excising
  their own clause from one line is seven conflicts on that line, and it is the same argument this
  slice already applies to `commands/telemetry.md`'s frontmatter.
- **No behavior change.** `scripts/ptp-otel-sink.js` (which performs the derivation),
  `scripts/ptp-telemetry-analyze.js`, and `README.md` are not modified.

## Context

`skills/ptp-telemetry/SKILL.md` is a 23-section monolith. `## 12. export` (lines 1023–1185) has six
subsections: §12.1 the raw store's mutability contract, §12.2 one command / no flag / no selector,
§12.3 determinism, §12.4 torn lines, §12.5 the refuse-while-a-receiver-is-live rule, §12.6 running it.
The derivation itself is not there — it lives in `scripts/ptp-otel-sink.js`, which the skill invokes as
`node <plugin>/scripts/ptp-otel-sink.js export --repo <repo root>` and whose one-JSON-object result it
relays.

`export` is the epic's cleanest leaf. It has exactly one caller (`/ptp:telemetry export`, dispatched
from `commands/telemetry.md`), exactly one refusal (a live receiver for this store → a single line
naming `/ptp:telemetry stop`, stopping nothing), no flag, no argument, no selector, and no behavioral
overlap with `report` or `analyze`. No pipeline command reaches it and no auto-start preamble runs
before it.

The gap is location, not behavior. The one structural complication is that `§12.x` is cited from
twenty-two places outside §12: nine comments in `scripts/ptp-otel-sink.js`, three in
`scripts/ptp-telemetry-analyze.js`, and ten line-level citations inside monolith sections (§9, §14,
§16, §21, §23, and the Hard rules block). The scripts are out of scope for this slice. Of the ten
in-monolith sites, §16/§21/§23 are *leaf* sections owned by concurrently-planned sibling slices and
the Hard rules block is `0044_09`'s — editing those during a concurrent epic is how a slice
manufactures merge conflicts, so they resolve through the stub instead. §9 and §14 are **substrate**
under `0044_01`, not sibling-owned; of their citations only one is a substrate→leaf pointer whose
target this slice extracts (line 1452, §14.7 → §12.5), and `0044_01` makes converting exactly that
pointer this slice's obligation. Line 683 (§9.6 → §12.1) needs no edit: §12.1 is substrate and stays
put, so its `§N` form remains valid. That constraint — not stylistic preference — decides the design.

## Goals

- A reader can obtain `export`'s complete contract by reading one focused skill, without loading the
  ledger, receiver, report, or analysis material.
- `/ptp:telemetry-export` and `/ptp:telemetry export` both resolve to `ptp-telemetry-export` and
  produce identical behavior, including the identical refusal line naming `/ptp:telemetry stop`.
- Every `§12.x` citation in the repository — including the ones in the two out-of-scope scripts —
  still resolves in at most one hop after the move, with the section number still identifying the
  same content at the far end.
- `skills/ptp-telemetry/SKILL.md` no longer states `export`'s own contract (§12.2–§12.6) anywhere, and
  no clause of it exists in two places. §12.1 is not `export`'s contract — it is the raw store's, and
  it stays.
- The moved contract cites the substrate (`0044_01`) for the raw-store immutability, span-record, and
  mapping-table contracts instead of restating them — by **anchor id** in `0044_01`'s registered
  form, and opening with the *Substrate dependencies* list `0044_01`'s leaf reference contract
  requires of every extracted leaf.

## Non-goals

- **No change to `scripts/ptp-otel-sink.js`.** Not its derivation, not its ordering implementation,
  not its probe, not its comments — including the `§12.x` references in them.
- **No change to the raw store's append-only posture**, and no new deduplication, record identity, or
  supersession mechanism.
- **No new flag, argument, or selector** for `export`, and no scoped or attribution-preserving form.
- **No README change.** The user-facing telemetry chapter is `0044_09_telemetry-router-and-docs`'s.
- **No retargeting of `§12.x` citations at their sites**, with exactly **two** named exceptions —
  preserved numbering plus the stub keeps the rest resolving, and final wording is `0044_09`'s to
  sweep. The two are the substrate→leaf pointers `0044_01` obliges the extracting slice to convert:
  `skills/ptp-telemetry/SKILL.md:1452` (§14.7 → §12.5) and §12.1's closing pointer at §12.3. No other
  citation site is touched.
- **No edit to `skills/ptp-telemetry/SKILL.md`'s frontmatter `description`.** `0044_01` reserves it
  for `0044_09`.
- **No re-shaping of the other six router arms**, of the monolith's other sections, or of its
  frontmatter beyond the single `export` clause.

## Alternatives considered

**A. Retained substrate stub carrying a `§12.x → §N` provenance map, new skill renumbered `§1`–`§5`.**
The stub would name the new command and skill and carry a `§12.2 → ptp-telemetry-export §1`, …
`§12.6 → §5` table, duplicated in the new skill so lookup works from either end. *Rejected on two
independently sufficient grounds, both settled by the converged `0044_01`.* First, `0044_01` requires
that "the extracted skill SHALL preserve the leaf's subsection numbering, so that a `§N` or `§N.M`
citation made before the extraction still resolves afterwards" — renumbering to `§1`–`§5` breaks that
SHALL and makes the map load-bearing rather than convenient. Second, `0044_01`'s retained-stub rule
allows the stub "a single added line pointing at the extracted leaf skill" and says "nothing else of
the section stays", so a multi-row map exceeds what the stub may hold. It was this slice's chosen
option while `0044_01` was still converging; the map's whole purpose — one-hop resolution — is
delivered by preserved numbering for free.

**B. Retarget every citation now.** Rewrite all twenty-two citations to name the new skill and section.
*Risk:* high — concurrent edits into seven sibling-owned sections. *Blast radius:* the whole monolith
plus both scripts. Rejected on two independently sufficient grounds: it modifies the executable, which
the slice brief puts out of scope, and it collides with siblings being planned and applied in parallel.

**C. Keep the `§12.x` numbering inside the new skill (chosen).** The new skill's sections stay
`§12.2`–`§12.6`, so every pre-existing citation resolves with no map: a `§12.4` comment in
`scripts/ptp-otel-sink.js` reaches the one-line stub, which names the new home, where `§12.4` still
identifies the torn-line contract. *Risk:* it ships a standalone document whose first numbered
section is "12.2" — a visible fragment marker, and the reason this option was rejected while
`0044_01` was still converging. *Effort:* low. *Reversibility:* high. *Blast radius:* the two new
files, one bullet in the router, one section body, two registry rows, and two substrate pointer lines
in the monolith. **Chosen** because `0044_01` converged on requiring exactly this — preserved
subsection numbering is what lets both bundled scripts stay unedited across all eight leaf slices —
and because the fragment-marker objection is a cosmetic cost `0044_09` can resolve once, globally,
against a settled file, whereas breaking the numbering guarantee is not recoverable slice by slice.
The `## Purpose` and the *Substrate dependencies* list give the document a proper head, so it does not
read as a raw fragment.

**D. Delete §12 outright and let `0044_09` sweep.** *Risk:* between this slice landing and `0044_09`
landing — each is its own PR — shipped script comments point at nothing. Rejected.

**E. Skill only, no new command.** *Effort:* lowest. Rejected: the epic's shape is one skill + one
command per subcommand, and a leaf with no command file defers invention to `0044_09` and makes this
slice not independently shippable.

## Design

`skills/ptp-telemetry-export/SKILL.md` carries a `## Purpose`, a `## Substrate dependencies` list, and
five numbered sections that are §12.2–§12.6 relocated clause for clause **at their existing numbers**:
§12.2 one command / no flag / no selector, §12.3 determinism, §12.4 torn lines, §12.5 the refusal,
§12.6 running it. There is no provenance map — the preserved numbers are the map. It **cites** rather
than
restates the substrate's raw-store append-only/immutable/single-writer contract, the span record and
its 26 columns, the two mapping tables, and the ledger join; and it delegates the derivation to
`scripts/ptp-otel-sink.js`, relaying that script's one JSON object (`action` ∈
`exported`/`refused`/`aborted`/`noop`/`failed`).

**The forward-reference rule** is load-bearing during a concurrent epic: the skill names
`/ptp:telemetry stop` (a *command*, which exists both before and after the epic) and never a sibling
skill's file path that may not exist when this slice lands; and it cites substrate contracts by
**anchor id plus the `ptp-telemetry` skill's name**, never by section number. `0044_01` registers
those anchor ids precisely so a leaf need not track the substrate's numbering, and its leaf reference
contract requires this form of every extracted leaf.

**`0044_01` is a hard precondition, not a hedge.** Earlier drafts carried a "if `0044_01` has not
landed" fallback that cited substrate contracts by contract name instead of by anchor. That branch is
removed: it permitted an implementation that violates the very leaf reference contract this slice
declares a dependency on, and with preserved numbering, carried anchors, and registry maintenance all
keyed to `0044_01`'s mechanisms, the degraded branch would have to fork every one of them. Apply
checks that `0044_01` has landed and STOPs if it has not.

`commands/telemetry-export.md` follows the no-argument command precedent set by `commands/version.md`
and `commands/master.md`: `description` + `argument-hint: "(no flag, no argument, no selector — …)"`, a framing paragraph, a
`## Steps` section whose first step invokes the skill and whose last step STOPs at its terminal state,
and a `## Hard rules` section limited to command-surface rules.

`commands/telemetry.md` gains **one** `export`-specific sub-bullet under step 1 routing `export` to
`ptp-telemetry-export`. The subcommand table row, every hard rule mentioning `export` (four of them —
the no-flag/no-argument rule, the `raw/`-reader note, the never-starts-or-stops-the-receiver rule, and
the no-selector rule), and the frontmatter
`description` all remain true after the move and are deliberately left untouched — the smallest
conflict surface available in a file seven siblings will also edit.

`skills/ptp-telemetry/SKILL.md`'s frontmatter `description` is **not** edited either. An earlier draft
excised its `and the global export that re-derives from it` clause, arguing that a monolith
advertising ownership of a contract it no longer holds can pull export work into the wrong document.
The concern is real but the remedy belongs to `0044_09`: `0044_01` explicitly reserves that
`description` for it, "which will know what actually left", and the same seven-concurrent-slices
argument this design applies to `commands/telemetry.md`'s frontmatter applies with equal force here —
seven leaves each excising one clause from one line is seven conflicts on that line. Nothing
operational depends on it in the meantime: `export` routing is decided by the step-1 sub-bullet in
`commands/telemetry.md`, not by the monolith's `description`, and the monolith's §12 stub names the
new skill explicitly. `0044_09` inherits one obligation from this slice — trim all seven clauses in
one pass — and it is recorded in the spec delta rather than left as a comment.

**§12.1 stays exactly where it is.** §12.1's raw-store contract binds the receiver as much as
`export`, so it is substrate, not this leaf's. `0044_01` settles how: it classifies §12.1
`class=substrate` **in place**, creating no separate substrate file — the substrate document *is*
`skills/ptp-telemetry/SKILL.md`. So §12.1 is not relocated, not renumbered, not retitled, never
copied into the export skill, and never deleted. Instead `0044_01`'s **retained-stub rule** applies:
a leaf `##` holding a substrate `###` keeps its heading and number as a **substrate stub** around
that subsection. `## 12. export` therefore survives with §12.1 verbatim beneath it at its own number
and anchor id, plus the single pointer line the stub rule allows. Exactly one copy, in the one
document that owns it. The `## 12` sentinel is flipped from `class=leaf owner=export` to
`class=substrate`, and §12.1's `raw-store-immutability` sentinel is left byte-identical.

**The registry moves with the anchors.** `0044_01` requires its `## 0` anchor registry to stay in
exact bijection with the file's sentinels. Two of the anchors it registers — `export-scope` (§12.2)
and `export-requires-receiver-stopped` (§12.5) — leave this file with their sections, so their rows
must leave the registry with them or the bijection breaks the moment this slice lands. This slice
therefore removes those two rows and reclasses the `export-methodology` row to `substrate`, and the
new skill opens its own small registry for the anchors it now hosts. `0044_01` states the bijection
invariant but names no owner for maintaining it across an extraction; the extracting slice is the only
party that can, so this slice does it and the spec delta records the obligation for the seven leaves
that follow.

## Risks & edge cases

- **A clause is silently lost in the move.** Handled by a verification task that greps distinctive
  phrases from each of §12.2–§12.6 in the new skill.
- **A clause is duplicated** — copied out but also left behind. The same greps run in the opposite
  direction against the monolith, where only the stub's map may mention `§12.x`.
- **`0044_01` has not landed when this applies.** Apply STOPs. The slice's anchor citations, carried
  sentinels, registry maintenance, and stub form are all defined against `0044_01`'s mechanisms, so
  there is no honest degraded mode — a fallback would silently produce a leaf that violates the
  contract it declares a dependency on. The dependency is declared in `## Source` and checked at
  apply.
- **The registry↔sentinel bijection breaks when anchors leave the file.** This is the failure a
  reviewer would most likely miss, because both halves look locally correct. Handled by making
  registry maintenance an explicit task with its own verification, in both files.
- **The new skill's first numbered section is `§12.2`.** A visible fragment marker, and the honest
  cost of preserved numbering. Accepted: `0044_01`'s numbering guarantee is what keeps ~250 script
  citations valid across eight slices, and `0044_09` can renumber once against a settled file if it
  chooses. The `## Purpose` and *Substrate dependencies* head the document so it does not read as a
  severed fragment.
- **§12.1 itself cites §12.3.** Its determinism aside ("§12.3's total ordering orders non-identical
  rows just as stably") becomes a substrate→leaf reference across files once §12.3 leaves. `0044_01`
  permits such a pointer only through a **registered anchor**, and §12.3 has none — so this slice
  mints one in the new skill (`export-determinism`, registered in that skill's own registry) and
  repoints the aside at it. It is the one edge `0044_01`'s audit could not have listed, because §12.1
  was still leaf-classified when that audit ran and the reference was leaf→leaf then.
- **Concurrent sibling edits to `commands/telemetry.md` and the monolith.** Every edit outside the two
  new files is minimal and arm-local: one router bullet, one section body, two pointer lines, and
  three registry rows. No sibling-owned section is touched, and neither frontmatter is edited.
- **A reader follows `§12.4` from `scripts/ptp-otel-sink.js` and lands nowhere.** The retained stub
  names the new skill, where `§12.4` still is the torn-line contract; this is the constraint that
  chose the design.
- **The skill drifts from the sink's behavior.** The skill states the contract and cites the script by
  path; it does not restate the algorithm, and the script is unchanged by this slice.
- **Someone "fixes" the extraction by adding a scoped `export`.** The impossibility argument for
  global-only travels with §12.2 into the new skill, at that same number, and the command's hard rules
  repeat the no-flag/no-argument prohibition.

## Impact

- **Spec capability:** `telemetry` (`openspec/specs/telemetry/spec.md`, 42 requirements). Three
  requirements are ADDED. The two behavioral requirements — *export re-derives every span CSV
  deterministically from the raw store* and *The raw store is append-only, immutable, and written only
  by the receiver* — are **unmodified**, because behavior is unchanged; that is the point of the slice.
- **Backwards compatibility:** `/ptp:telemetry export` continues to work unchanged; `/ptp:telemetry-export`
  is additive. No user-visible behavior changes.
- **Telemetry:** none — this slice changes documentation location, not any write point.
- **Docs:** README's telemetry chapter is intentionally left to `0044_09_telemetry-router-and-docs`;
  nothing it currently says about `export` becomes false.
- **Migration:** none.

## Success criteria

1. `skills/ptp-telemetry-export/SKILL.md` and `commands/telemetry-export.md` exist; the skill carries
   §12.2–§12.6's contract with no clause lost **at those same section numbers**, opens with a
   *Substrate dependencies* list naming the substrate anchors it relies on, and carries the
   `export-scope` and `export-requires-receiver-stopped` anchor ids unchanged onto their relocated
   sections.
2. `skills/ptp-telemetry/SKILL.md` retains `## 12. export` as a substrate stub holding §12.1 verbatim
   at its own number plus a single pointer line, with no copy of the moved §12.2–§12.6 contract and
   no provenance map; its frontmatter `description` is unchanged.
3. `commands/telemetry.md`'s `export` arm invokes `ptp-telemetry-export`; the other six arms are
   unchanged.
4. `git diff --name-only` shows no change to `scripts/ptp-otel-sink.js`,
   `scripts/ptp-telemetry-analyze.js`, or `README.md`.
5. Every `§12.x` citation in the repository resolves in at most one hop, and the number identifies the
   same content at the destination.
6. `0044_01`'s registry↔sentinel bijection holds in both files: the monolith's `## 0` registry no
   longer lists `export-scope` or `export-requires-receiver-stopped`, lists `export-methodology` as
   `substrate`, and the new skill's registry lists exactly the anchors its sentinels carry.
7. `npx -y openspec validate 0044_06_telemetry-export-leaf --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0044_06_telemetry-export-leaf\brainstorm.md` — the brainstorm this proposal transcribes.
- `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` §12 (lines 1023–1185) — the material being moved.
- `E:\git\AlmogMaayan\ptp\commands\telemetry.md` — the seven-arm router.
- `E:\git\AlmogMaayan\ptp\scripts\ptp-otel-sink.js` — the executable `export` delegates to (unchanged).
- `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md` — the `telemetry` capability.

Part of splitting "split the ptp-telemetry monolith into one skill + one command per subcommand" into
slices 0044_01_telemetry-substrate-core, 0044_02_telemetry-status-leaf, 0044_03_telemetry-setup-leaf,
0044_04_telemetry-start-leaf, 0044_05_telemetry-stop-leaf, 0044_06_telemetry-export-leaf,
0044_07_telemetry-analyze-leaf, 0044_08_telemetry-report-leaf, 0044_09_telemetry-router-and-docs.
This slice depends on 0044_01_telemetry-substrate-core.
