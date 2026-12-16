# 0044_01_telemetry-substrate-core

## Why

`skills/ptp-telemetry/SKILL.md` is a 3,459-line monolith holding both the shared telemetry contract
every ptp component depends on and the private methodology of seven `/ptp:telemetry` subcommands,
with no stated boundary between them and no citation handle that survives a section being removed —
so the eight leaf-extraction slices that follow have nothing safe to cut along.

## What Changes

- Add a new `## 0. The substrate map and the leaf reference contract` section to
  `skills/ptp-telemetry/SKILL.md`, placed after `## Purpose` and before `## 1`, holding the
  classification rule, the anchor syntax, the anchor registry, the frozen-numbering rule, and the
  leaf reference contract.
- Add **71 anchor sentinels** — HTML comments of the form
  `<!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->` — above the
  headings they anchor, giving every citable section a stable, number-independent handle and every
  region an explicit `substrate` / `leaf` classification.
- Classify as **substrate**: §§1–7, §9, §10, §11, §14, §15, §22, plus the sub-section carve-outs
  §12.1, §13.2, §17.0, §17.1, §17.2, and §19's footer obligation.
- Classify as **leaf**: §8 (`status`), §12 (`export`), §13 (`setup`), §14.1 (`start`), §14.5
  (`stop`), §16–§18, §17.3–§17.7, §19.1–§19.5, §20, §21 (`report`), §23 (`analyze`) — marked,
  **not** removed. §14 as a whole stays substrate: its lockfile/identity/state contract is shared by
  `start`, `stop`, and `status` alike, and only the two per-subcommand *procedure* subsections
  §14.1 and §14.5 are leaves — so `0044_04` and `0044_05` have an explicit cut line rather than none.
- Add four `## Hard rules` bullets: frozen numbering plus the redirect stub, the
  anchor-is-the-cross-file-citation
  rule, the leaf reference contract, and the non-normative substrate→leaf back-reference rule.
- Repoint the 15 existing external `§N` citations in `skills/ptp-run-at-model/SKILL.md`,
  `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-config/SKILL.md`, and `commands/telemetry.md` at
  anchors, and add **six** new anchor citations at prose-only sites in three files —
  `skills/ptp-full-apply/SKILL.md` (4), `skills/ptp-config/SKILL.md` (1, at its
  `telemetry.root`-validity paragraph), and `skills/ptp-change-selector/SKILL.md` (1) — for the
  contracts they already rely on. 21 citation sites in all.
- No behavior change: the skill keeps its `name` and path, no methodology is removed, no leaf skill
  or command is created, and `/ptp:telemetry`'s seven subcommands behave identically.

## Context

`skills/ptp-telemetry/SKILL.md` (3,459 lines) is the single source of truth for four stacked layers:
the run ledger (§§1–8), the OTLP span layer (§§9–15), the report layer (§§16–21), the Codex layer
(§22), and the analyze layer (§23). Twenty-five other files reference it (excluding three historical
proposals under `openspec/superseded/`) — `skills/ptp-run-at-model`, `skills/ptp-codex-mode`,
`skills/ptp-config`, `skills/ptp-full`, `skills/ptp-full-apply`, `skills/ptp-parallel-fanout`,
`skills/ptp-backlog-continue`, `skills/ptp-workflow-cache-heal`, `skills/ptp-change-selector`,
`agents/ptp-apply.md`, `agents/ptp-review.md`, `workflows/ptp-full-apply.js`,
`scripts/ptp-otel-sink.js`, `scripts/ptp-telemetry-analyze.js`, `commands/telemetry.md`,
`commands/full-plan.md`, `commands/plan-multiple.md`, `README.md`, `openspec/tasks/tasks.md`, and
seven files under `openspec/specs/`.

Every one of those references, and every one of the file's own cross-references, is keyed to a
section **number**. The working tree carries **400** internal `§N` citations inside `SKILL.md`,
**254** more inside the two bundled executables whose header comments are normative
(159 in `scripts/ptp-otel-sink.js`, 95 in `scripts/ptp-telemetry-analyze.js`), and **15** in other
skills and commands. Section numbers are precisely what leaf extraction destroys, so today there is no way to
remove `export`'s or `setup`'s methodology without invalidating hundreds of citations at once.

There is also no stated substrate/leaf boundary. Worse, the boundary is not even at `##` granularity:
§17 is a `report` section containing three cross-subcommand invariants (§17.0's banned
`wall − Σllm − Σtool` subtraction, §17.1/§17.2's never-conflated work-vs-elapsed figures) that
`analyze` already inherits by reference; §19's preamble states a cross-subcommand footer obligation
while §19.1–§19.5 are `report`-specific; and substrate §22 and §14 each contain subsections that
serve the `setup` and `status` subcommands. This slice supplies the missing boundary and the missing
handles, and nothing else.

## Goals

1. Every substrate region of `skills/ptp-telemetry/SKILL.md` carries an explicit `class=substrate`
   anchor, and every leaf region carries `class=leaf owner=<subcommand>` — so a reader or a later
   slice can determine any section's class from the file itself.
2. Every citable section carries a stable, number-independent anchor id, and the id is the citation
   form used across files. **Registry completeness is bounded by the a/b/c rule in `design.md` §3,
   and its criterion (c) is discharged exhaustively over every one of the nineteen `class=leaf`
   regions, not over one leaf**: every substrate section or subsection cited from any leaf region
   inside `SKILL.md` carries an anchor, so no leaf can be obliged to cite a substrate target that has
   no anchor to cite. Leaf-owned subsections get an anchor only when the
   a/b/c rule independently requires one; a leaf→leaf citation is resolved by frozen numbering and
   the redirect stub, not by an anchor.
3. Section numbering is frozen and never reused, and every extracted leaf leaves a numbered redirect
   stub behind while its new skill preserves its subsection numbering — so the 400 internal and 254
   script-header `§N` citations stay resolvable across all eight following slices **with no edits to
   either script beyond the citations extraction actually makes cross-file: at most a handful of
   comment-line repoints of a file-identity fact (a header's `Normative contract:` pointer to the
   file that now owns the methodology). No `§N` citation token, no logic, no behavior, and no
   executable line changes in either script.** (The scripts cite leaf sections heavily — §12.x,
   §13.x, §14.1, §14.5, §17.5, §18.2, §19.4, §20.4, §21.x, §23.x — so freezing without the stub would
   not have sufficed.) This slice itself edits **zero** lines of either script (Non-goals below).
4. A leaf reference contract states exactly what a leaf must cite, what it may restate, and in which
   direction citations may be normative.
5. The skill keeps `name: ptp-telemetry` and its path, so name-based resolution holds for all 25
   referrers with no change to the skill's identity; the only referrer edits are the 21 citation
   sites in Task 8, each of which replaces or adds a citation token and nothing else.
6. `/ptp:telemetry` behavior is byte-identical: no methodology removed, none added, no subcommand
   changed.

## Non-goals

- **Creating any leaf skill or command.** Slices `0044_02`–`0044_08` do that.
- **Deleting or moving any subcommand methodology.** Regions are marked in place.
- **Any behavior change** to `/ptp:telemetry`, the receiver, the ledger, the CSV schema, or the
  mapping tables.
- **Editing `scripts/ptp-otel-sink.js` or `scripts/ptp-telemetry-analyze.js` in this slice** (254
  `§N` citations between them). Frozen numbering makes
  their `§N` headers stay correct; rewriting a shipped executable's citation *form* would add
  behavior risk for no gain. This is a non-goal of **this** slice and a standing prohibition on
  editing either script's `§N` citations; it is **not** a prohibition on a later slice repointing a
  header's file-identity pointer when that slice genuinely moves the file the header names (Goal 3).
- **Rewriting the 400 internal `§N` citations.** Frozen numbering keeps them valid; converting them
  is churn each leaf slice does for its own now-cross-file citations.
- **Changing the skill's frontmatter `description`.** It is the routing surface, and trimming it
  belongs to `0044_09`, which will know what actually left.
- **Restructuring `commands/telemetry.md`.** Its `§16` citation is repointed; its seven-subcommand
  table and dispatch stay byte-identical.
- **Touching `README.md`'s skill-registry row.** The skill's scope does not change here.

## Alternatives considered

**A — Physically reorder the file: substrate first, leaves after, renumbered.** Makes the boundary
self-evident and lets a leaf slice cut a contiguous tail. Rejected: renumbering invalidates all ~670
`§N` citations simultaneously — 400 internal, 254 in two shipped executables whose headers are
normative, 15 external — and produces a whole-file diff in which no reviewer can distinguish a moved
sentence from an edited one. That is fatal for a change whose entire claim is behavior preservation.
Blast radius: the whole telemetry surface. Reversibility: poor.

**B — A registry table at the top of the file and nothing else.** Smallest diff, one place to read.
Rejected as the sole mechanism: the table becomes the only copy of the boundary and drifts silently
the moment a section moves; nothing at the section itself tells an editor it is substrate; and it
cannot express the sub-section boundaries (§17.0–§17.2, §19's preamble, §12.1, §13.2) without
line-range bookkeeping that rots immediately. Kept as the *discoverability* half of the chosen option.

**C — In-place anchor sentinels carrying the classification, plus a registry, with numbers frozen
(chosen).** Three mechanisms each doing one job: the sentinel is the stable handle, the `class=`
attribute is the delimitation, frozen numbering is the backward-compatibility guarantee. The diff is
additive (comment lines, one new section, four Hard-rules bullets, 15 repoints), the invariants are
mechanically checkable, and each later slice gets an exact cut line. Precedent exists in this repo:
`skills/ptp-backlog/SKILL.md` already uses literal `<!-- ptp-backlog:begin -->` / `<!-- ptp-backlog:end -->`
sentinels as a matched contract. Blast radius: one file plus five citation sites. Reversibility:
complete — deleting the comments restores the prior file.

## Design

**Anchors and classification are orthogonal.** An *anchor* is a stable citation handle; *any* citable
section gets one, substrate or leaf. A *class* says who owns the region and which slice may move it.
This separation is what resolves the awkward cases: a substrate section may cite a leaf section
through a registered anchor, marked non-normative, and the leaf slice that later extracts it is
obliged to carry the anchor id unchanged into the new file.

**Sentinel form and region rule.** The sentinel is
`<!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->` on its own
line immediately above the heading it anchors. It is *begin-only*: a region extends from its sentinel
to the next sentinel at the same or shallower heading depth. A leaf `##` may therefore contain a
substrate `###` and vice versa — exactly what §12, §13, §17, §19, §22, and §14 need. The partition
is total across the numbered body (`## 0`–`## 23`) by construction, so every heading there falls in
exactly one region; the unnumbered `## Purpose` and `## Hard rules` bracket the partition and are
deliberately outside it, with the last region terminating at `## Hard rules`.

**Which subsections get anchors.** A `##` section always gets one. A `###` subsection gets one only
when (a) its class differs from its parent, (b) it is cited **by anchor** from outside `SKILL.md`
(the two `§N`-exempt bundled scripts do not count — they keep citing by number), or (c) it is
cited across a substrate/leaf boundary inside `SKILL.md`. That yields 24 section anchors (§0–§23) and
47 subsection anchors — 71 total, each individually justified in `design.md`.

**Criterion (c) is applied exhaustively across every leaf region, and only in the leaf→substrate
direction.** Because a leaf must be able to cite every substrate contract it depends on *by anchor*
once extraction makes that citation cross-file, criterion (c) is discharged for **every** substrate
`###` cited from **any** of the nineteen `class=leaf` regions — spanning all seven leaf-owning
subcommands (`status`, `export`, `setup`, `start`, `stop`, `report`, `analyze`) and therefore all
seven leaf-extraction slices, not the `analyze` leaf alone. The full audit is `design.md` §3.2. The
mirror direction is deliberately asymmetric: a leaf
citing another leaf's subsection gets no anchor, because that target is owned by a sibling slice, has
exactly one citer, and is already resolved by frozen numbering plus the redirect stub. `design.md` §6
LR-3 states the citation form that follows from this.

**Two substrate additions beyond the epic's brief.** Auditing every citation that leaves a substrate
region and lands in a leaf section produced exactly ten edges. Eight are informational pointers.
Two are normative dependencies of substrate on leaf, meaning the brief's substrate set is not
self-contained:

- `SKILL.md:683` — §9.6 asserts the raw store "is append-only, immutable, and single-writer
  (§12.1)"; that single-writer rule is what §9.3's port-drift gate exists to protect. **§12.1 is
  reclassified substrate** (`raw-store-immutability`).
- `SKILL.md:806` — §10.4 populates the Bash-command field "only when `OTEL_LOG_TOOL_DETAILS` is set
  (§13.2)"; `SKILL.md:1534` — §15.2's four-key preamble gate is over §13.2's keys; and
  `skills/ptp-run-at-model/SKILL.md:670` already cites §13.2 as where the key set is "enumerated
  once … and never restated here". **§13.2 is reclassified substrate** (`telemetry-env-keys`).

The remaining six back-references (§1→§21, §9.7→§21, §10.x→§17.5, §2.1→§13.4, §9.4→§13.4,
§14.7→§12.5) stay as they are and become *registered, non-normative* substrate→leaf pointers — they
keep the `§N` notation, since they are internal; "registered" constrains their **targets** (each of
which gains an anchor), and the slice that extracts a target converts the pointer then.

**Frozen numbering.** Substrate section numbers are permanent; leaf extraction leaves a number
unused rather than renumbering. This is the single decision that keeps `scripts/ptp-otel-sink.js`
and `scripts/ptp-telemetry-analyze.js` — which carry ~120 `§N` citations as normative header prose —
untouched by this slice, and keeps every one of those `§N` citations correct and unedited across all
eight that follow. It does not, and cannot, freeze a header's *file-identity* pointer: see Goal 3.

**Citation policy split by locality.** Inside `SKILL.md`, `§N` citations are left as they are
(frozen numbering keeps them valid), and the two bundled executables are a closed, named exemption
that keeps `§N` for the same reason. Across all other files, citations use the anchor. This slice
repoints only the 15 external sites; each leaf slice converts its own citations when extraction makes them
cross-file.

## Risks & edge cases

- **Registry and sentinels drift apart.** Two representations of one list. Handled by a verification
  task asserting a bijection: every `id=` appearing in a sentinel appears exactly once in the
  registry table and vice versa.
- **A heading falls in no region, or in two.** The region rule is total across `## 0`–`## 23` by
  construction, but a mis-nested sentinel could break it. Handled by a verification task that walks
  every `##`/`###` heading in that range and asserts exactly-one coverage, and that asserts the two
  bracketing sections (`## Purpose`, `## Hard rules`) are outside the partition — in particular that
  `## Hard rules` is **not** swept into `analyze-methodology`'s leaf region by the begin-only rule.
- **A reviewer cannot tell the change is additive.** Handled by asserting the diff contains no
  deletions other than the repointed citation fragments and modifies no sentence carrying
  SHALL/MUST/never/always.
- **A later slice renumbers anyway**, silently invalidating ~670 citations. Handled by stating frozen
  numbering both as a `## Hard rules` bullet — the strongest normative surface in the file — and as a
  spec requirement.
- **`0044_03` (setup) or `0044_06` (export) carries away §13.2 or §12.1.** Handled by recording the
  promotion in the substrate map itself, where those slices will read it, and in `## Source` below.
- **A leaf `##` holding a substrate `###` is extracted, orphaning the substrate subsection.** After
  `0044_06` moves `export`, §12.1 would have no parent heading; the same holds for §13.2 under
  `0044_03` and for §17.0–§17.2 under `0044_08`. Handled by the **retained-stub rule** (§0.4, LR-5):
  a leaf `##` that contains any substrate subsection is never deleted outright — its heading and
  number are retained as a substrate stub holding those subsections plus a one-line pointer to the
  extracted leaf skill. §12, §13, and §17 are the three sections this applies to.
- **An anchor id is later renamed.** That is a breaking change to every citer. The reference contract
  states ids are stable for the life of the plugin.
- **Empty/boundary case: a section with no subsections** (§4, §5, §7, §8, §18, §20, §21) needs only
  its section anchor; the rule already covers it.
- **Unhappy path: `openspec validate --strict` rejects a delta.** Fixed within the agreed direction;
  the direction itself (anchor + classify in place) is not negotiable by validation.

## Impact

- **Spec capability:** `telemetry` (`openspec/specs/telemetry/spec.md`, 4,457 lines, 42
  requirements). This slice ADDs five requirements and modifies none — no existing requirement's
  behavior changes.
- **No other capability is touched.** `openspec/specs/run-at-model/spec.md` and
  `openspec/specs/codex-mode/spec.md` reference the telemetry skill by name but pin no `§N`
  citation, so repointing a citation's *form* needs no delta there.
- **Backwards compatibility:** N/A — pre-production plugin. Within the plugin, compatibility is
  total: the skill name and path are unchanged and all 25 referrers resolve unedited.
- **Telemetry:** none of the telemetry *behavior* changes; this change is about the document that
  describes it.
- **Docs:** `README.md` is deliberately untouched (see Non-goals).
- **Migration:** none. The eight following slices consume the anchors this slice creates.

## Success criteria

1. Every section named substrate by this proposal carries a `class=substrate` anchor sentinel, and
   every leaf section carries `class=leaf owner=<subcommand>`.
2. `## 0` exists between `## Purpose` and `## 1`, and contains the classification rule, the anchor
   syntax, the complete registry, the frozen-numbering rule, and the five-rule leaf reference
   contract.
3. Every anchor id appears exactly once as a sentinel and exactly once in the registry table
   (bijection holds in both directions), and **every substrate `##`/`###` cited from any leaf region
   inside `SKILL.md` carries an anchor** — criterion (c) is complete in the leaf→substrate direction.
   The claim rests on a walk of **all nineteen `class=leaf` regions**, covering all seven leaf-owning
   subcommands (`status`, `export`, `setup`, `start`, `stop`, `report`, `analyze`) rather than the
   `analyze` leaf alone, and its pass condition is that the set of unanchored substrate targets found
   is **empty** (`design.md` §3.2, Task 10.1a). A per-leaf spot check does not discharge it.
4. Every `##` and `###` heading **from `## 0` through the end of `## 23`** is covered by exactly one
   classification region. `## Purpose` (which precedes `## 0`) and `## Hard rules` (which follows
   `## 23`) sit **outside** the partition by design; the final numbered region terminates at
   `## Hard rules` rather than running to end of file.
5. The 15 external `§N` citations in `ptp-run-at-model`, `ptp-codex-mode`, `ptp-config`, and
   `commands/telemetry.md` cite anchors, and six added citations give `ptp-full-apply` (4),
   `ptp-config` (1) and `ptp-change-selector` (1) anchors for the contracts they rely on —
   21 citation sites total.
6. `skills/ptp-telemetry/SKILL.md` frontmatter `name` is still `ptp-telemetry`, the file path is
   unchanged, and `grep -rl ptp-telemetry` still resolves for all 25 referrers.
7. `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` are unmodified **by this
   slice** — `git diff --name-only` lists neither.
8. No sentence containing SHALL/MUST/never/always in `SKILL.md` is modified, and no methodology
   section is removed.
9. `npx -y openspec validate 0044_01_telemetry-substrate-core --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0044_01_telemetry-substrate-core\brainstorm.md`
- Primary surface: `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md`
- Referrer audit: `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`,
  `skills/ptp-config/SKILL.md`, `skills/ptp-change-selector/SKILL.md`,
  `skills/ptp-full-apply/SKILL.md`, `commands/telemetry.md`, `scripts/ptp-otel-sink.js`,
  `scripts/ptp-telemetry-analyze.js`

**Cross-reference.** Part of splitting "split the ptp-telemetry monolith into one skill + one command
per subcommand" into slices `0044_01_telemetry-substrate-core`, `0044_02_telemetry-status-leaf`,
`0044_03_telemetry-setup-leaf`, `0044_04_telemetry-start-leaf`, `0044_05_telemetry-stop-leaf`,
`0044_06_telemetry-export-leaf`, `0044_07_telemetry-analyze-leaf`, `0044_08_telemetry-report-leaf`,
`0044_09_telemetry-router-and-docs`. This slice has no dependencies — it is the foundation the other
eight depend on.

**Note to `0044_03` and `0044_06`:** §13.2 (the eight `env` keys) and §12.1 (the raw store's
mutability contract) are classified **substrate** by this slice and must stay in
`skills/ptp-telemetry/SKILL.md` when the `setup` and `export` leaves are extracted.

## Amendment 1 — post-convergence, in response to `0044_07`'s cross-slice recheck

These artifacts converged, and were then amended, in a targeted way, after sibling slice
`0044_07_telemetry-analyze-leaf` recorded two blocking prerequisites against this slice during its
post-join recheck (`0044_07/design.md` §3.3 and §6). Both were upheld. Full record in
`reviews/plan.json > amendments`.

1. **Registry gap (`0044_07` §3.3, LR-3).** The `analyze` leaf (§23) makes 90 outbound citations
   across 29 distinct sections; only 15 were anchored. Re-derived against the live monolith and
   confirmed. Six of the fourteen unanchored targets — §9.1, §9.6, §10.2, §10.3, §10.5, §11.2 — are
   **substrate** subsections cited across the boundary, i.e. criterion-(c) cases the registry should
   already have covered; anchors are minted for all six and the registry grows from **60 to 66**.
   The other eight — §12.4, §17.4, §18.2, §19.4, §20.1–§20.3, §21.2 — are **not** substrate-adjacent:
   each is a private subsection of a *sibling leaf* (`export`, `report`), so anchoring them would
   publish a handle for another subcommand's private methodology to serve a single citer. They stay
   unanchored, and LR-3 gains a **closed third case** covering exactly them (`design.md` §3.2, §6).
   Criterion (c) is now stated as exhaustive in the leaf→substrate direction, which is what keeps
   that third case from ever swallowing a substrate citation.
2. **Goal 3 overreach (`0044_07` §6).** Goal 3 said "zero edits to either script", which is broader
   than `design.md` §5's own "edit only the citations extraction makes cross-file". Goal 3, the
   matching non-goal, `design.md` §5/§8, the spec delta, and the `§0.3` prose in `tasks.md` are all
   narrowed to the resolvability guarantee: **no `§N` token, no logic, no behavior, no executable
   line changes**, with a bounded permission to repoint a script header's *file-identity* pointer
   when a slice genuinely moves the file that header names. This slice still edits **zero** script
   lines; that stronger, slice-local property is success criterion 7.

`0044_07`'s own artifacts were **not** edited. Its `design.md` §3.3 still describes the registry as
having 60 anchors and 14 unresolvable citations — stale in count only, and superseded by this
amendment; its declared blocking prerequisites are both discharged.

## Amendment 2 — in response to the apply agent's own criterion-(c) recheck

Amendment 1's registry-completeness claim was **false**, and the apply agent implementing this slice
found it. Having placed all 66 sentinels and both repoint sets (40 of 41 tasks), it correctly
**blocked** on the final verification task rather than signing off: the audit that produced Amendment
1's "66 anchors is exhaustive" claim had walked only the `analyze` leaf's (§23) outbound citations,
so it could not see a substrate target cited from any of the other six leaf-owning subcommands. That
is a scope defect in the audit, not an arithmetic one — the number was a symptom.

Re-running the audit as a walk of **all nineteen `class=leaf` regions** — the unit is the region, not
the leaf `##`, and the citing side is what obliges an anchor — surfaced **five** further substrate
targets cited from a leaf with no anchor:

| Substrate target | Cited from | Anchor id minted |
|---|---|---|
| §2.1 The store carries its own git policy | §12.3 (`export`), 3 citations | `store-git-policy` |
| §3.2 Command → phase mapping | §18.4 (`report`), 1 citation | `command-phase-mapping` |
| §10.1 The 26 columns | §16.1, §18.3 (`report`), 2 citations | `span-csv-columns` |
| §11.4 Never dropped, never guessed | §19.1, §21.2 (`report`), 2 citations | `join-never-drops` |
| §15.5 Caching (a MAY, and a qualified one) | §14.1 (`start`), 1 citation | `preamble-cache` |

All five are `class=substrate` inside `class=substrate` parents and carry no `owner=`, so like the six
minted by Amendment 1 they are pure citation handles that change no heading's class. The registry goes
**66 → 71** (24 section + 47 subsection anchors), and the per-task cumulative sentinel counts move to
16 / 42 / 52 / 71.

**The completeness claim itself is what was fixed, not just the number.** `design.md` §3.2 now states
the audit's *unit* (the leaf region), its *scope* (all nineteen, all seven leaf-owning subcommands),
its *method* (resolve every `§N` in every leaf-governed line to its heading's governing class), and
its *pass condition* (the set of unanchored substrate targets is empty) — and says in terms that
walking one leaf is insufficient and was the original error. Success criterion 3 and `design.md` §9's
verification item 1a carry the same whole-partition framing, so the check that failed to catch this
now cannot pass without covering every leaf. The delta spec needed no edit: it already required the
condition to hold for "any `leaf` region", which the audit — not the requirement — had under-served.

Full record in `reviews/plan.json > amendments`. No sibling slice's files were touched.
