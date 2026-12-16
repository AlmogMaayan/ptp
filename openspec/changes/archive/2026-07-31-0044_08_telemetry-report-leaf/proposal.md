# 0044_08_telemetry-report-leaf

## Why

`skills/ptp-telemetry/SKILL.md` is a 3,459-line single source of truth covering five unrelated
concerns, and the `/ptp:telemetry report` layer is the largest tenant at **723 lines** (§§16–21), of which roughly
**600** are `report`-owned leaf regions under `0044_01`'s classification.
Every question about `report` costs a reader the whole file, and every one of epic `0044`'s nine
slices is contending for edits to it. This slice moves those leaf regions into their own skill and
gives them their own command, changing **no** behaviour.

## What Changes

- **New `skills/ptp-telemetry-report/SKILL.md`** — holds the `report`-owned regions of the present
  §§16–21, **keeping their existing numbers** (`§16`, `§17.3`–`§17.7`, `§18`, `§19.1`–`§19.5`, `§20`,
  `§21`): the selector delegation and the literal `write`-keyword strip; `concurrency_factor`, the
  one-authoritative-set input rule, the nested-chain diagnostic, the ordering rule, and the wall-time
  source record; the phase/`agent_role`/`span_kind` and `tool_class` breakdowns, the three `N = 10`
  sink lists, and the derived per-iteration review view; the five report-specific footer items; the
  write posture and the two empty cases; and retention pruning.
- **The cross-subcommand invariants stay in the substrate and are cited, never moved.** `0044_01`
  classifies §17.0 (`banned-subtraction`), §17.1 (`aggregate-work-time`), §17.2 (`elapsed-wall-time`)
  and §19's footer obligation (`data-quality-footer-obligation`) as **substrate**, because `analyze`
  inherits all four. This slice cites them by anchor and restates none of them.
- **New `commands/telemetry-report.md`** — a standalone `/ptp:telemetry-report` front door, a thin
  wrapper that passes `$ARGUMENTS` through verbatim and parses nothing.
- **`commands/telemetry.md`'s `report` arm rewired** to invoke `ptp-telemetry-report`. The router
  keeps the subcommand; its Steps are not renumbered and no other arm is touched.
- **The monolith keeps all six `## 16.`–`## 21.` headings**, in the two stub forms `0044_01`'s
  frozen-numbering rule defines: §16, §18, §20 and §21 become **plain redirect stubs**; §17 becomes a
  **retained substrate stub** holding §17.0–§17.2 verbatim plus one pointer line; and §19 — a
  substrate `##` whose subsections are the leaves — simply **keeps its obligation** and loses
  §19.1–§19.5 to the new skill. Because the new skill preserves the numbers, a pre-split `§17.4`
  reference resolves without editing any referring site.
- **The monolith's `## Hard rules` is not touched at all.** `0044_01` puts that section outside the
  partition and reserves it for `0044_09`; nine slices each excising "their" bullets would be a
  per-slice re-partitioning of one list. The new skill states its own four report-owned rules as new
  prose — `concurrency_factor`, the derived-files-only input rule, the posture, and the pruning rule —
  and **cites** rather than restates the three substrate-owned ones (§17.0's banned subtraction,
  §17.2's wall-time union, §19's footer obligation). The interim overlap in the monolith's tail is the
  same deferral, for the same reason, as its frontmatter `description`.
- **Eight of the nine `owner=report` anchor ids travel unchanged into the new skill** —
  `report-methodology`, `report-selector-delegation`, `report-concurrency-factor`,
  `report-nested-chain-diagnostic`, `report-breakdowns`, `report-footer-items`,
  `report-write-posture`, `retention`. The ninth, `report-headline-numbers` on §17, **stays** and is
  reclassified `class=substrate`: its subject is §17.0–§17.2, which is exactly what the retained stub
  holds. Each redirect stub takes a new `class=substrate` `*-stub` sentinel of its own, because
  `0044_01` requires every `##` in the numbered body to be anchored and covered by exactly one
  region — and the `## 0` registry is updated so its bijection with the sentinels still holds.
- **The three external citation sites `0044_01` repointed at travelling anchors are corrected** — two
  `[retention]` citations in `skills/ptp-config/SKILL.md` and one `[report-selector-delegation]` in
  `skills/ptp-change-selector/SKILL.md` — by changing **only the skill name** to
  `ptp-telemetry-report`. An anchor is a sentinel-backed handle, so a sentence naming `ptp-telemetry`
  stops naming the file that defines the id the moment the sentinel moves; a stub pointer line is a
  reading aid, not a resolution mechanism. `commands/telemetry.md`'s `[report-methodology]` citation
  is corrected as part of rewiring its `report` arm.
- **The mandatory footer is instantiated from the substrate's footer obligation** (landed by
  `0044_01`) by citation, not duplication; **`telemetry.retentionDays` stays a substrate config key**
  — only the pruning behaviour moves.
- **Spec deltas: six ADDED requirements in the `telemetry` capability.** No requirement is MODIFIED
  and none becomes false, because behaviour is unchanged.
- Not breaking. `/ptp:telemetry report [write] [selector]` behaves exactly as before.

## Context

`skills/ptp-telemetry/SKILL.md` spans five distinct concerns in one file: the run ledger (§§1–8), the
OTLP span layer (§§9–15), the report layer (§§16–21), the Codex layer (§22), and the analysis engine
(§23). The single-source-of-truth posture is correct and is not in question — `commands/telemetry.md`
is a thin wrapper by contract, and every consumer references the skill rather than restating it. The
problem is only that one file now answers five questions, so any of them costs the whole file to
load, and epic `0044`'s nine slices all queue behind it.

The report layer is the largest leaf and the most invariant-dense. It **hosts** the one **banned**
arithmetic form in the whole telemetry contract (`wall − Σllm − Σtool`, banned because the component
sums overlap and the remainder goes negative) and both never-conflated headline figures — all three
of which `0044_01` classifies as **substrate**, because `analyze` inherits them, so they stay behind
and are cited. It **owns** the one **irreversible deletion** in the whole
contract (`telemetry.retentionDays` pruning of the reported epic's `raw/`, which happens on a
**default** invocation), and the one **forbidden adjective** (`report` is never called "read-only",
not even qualified — `skills/ptp-telemetry/SKILL.md` §20.1 spends a paragraph on why "read-only
(except pruning)" is worse than useless). A careless bulk move rounds all of them off — and moving
the first three at all would break the substrate/leaf boundary `0044_01` established.

The gap is purely structural, and the surrounding surfaces are already correct: the manifests
(`.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`) enumerate no commands or skills, so
a new command needs no registration; and `skills/ptp-change-selector/SKILL.md` §Role B names
`telemetry report` as a set-capable consumer, which stays literally true because
`/ptp:telemetry report` continues to work.

## Goals

- A user can run `/ptp:telemetry-report [write] [selector]` and get exactly what
  `/ptp:telemetry report [write] [selector]` gives them, because both front doors invoke one skill
  with the same argument string.
- `skills/ptp-telemetry-report/SKILL.md` carries every report-owned invariant unchanged:
  `concurrency_factor` never phrased as a count of agents and stated **undefined** rather than
  printed; the one-authoritative-set input rule with `_unattributed/spans.csv` reaching the footer
  count alone; the nested-chain diagnostic; the `(unclassified)` row
  never merged into `other`; `N = 10` stated in the output; the derived per-iteration review view with
  both figures labelled; the five footer items including the **seven-row** Codex table; the
  `report.md`-only-on-`write` rule; the two empty cases; and the two-condition pruning candidate rule.
- The four substrate invariants the report layer hosts today — the banned subtraction, aggregate work
  time, elapsed wall time as a **union of intervals** that is never a sum and never a critical path
  including **every closed run's window** as a second interval set, and the footer obligation — stay
  in `skills/ptp-telemetry/SKILL.md` **byte-identical**, and the new skill cites each by its `0044_01`
  anchor rather than restating one word of it.
- The exact sentence *creates no file, modifies no existing file, and deletes only aged raw files*
  appears in every file that states the posture, and the phrase "read-only" is never applied to
  `report` anywhere.
- Any pre-split reference of the form `§17.4` still resolves, because the new skill **keeps that
  number** — `0044_01`'s frozen-numbering rule requires an extracted leaf to preserve its numbering —
  and the monolith's stub names the file it moved to.
- Every anchor id `0044_01` assigned to a report-owned region appears, unchanged, in the new skill, so
  no external citation that `0044_01` repointed at one of them dangles.
- Both front doors parse **nothing**: the `write` strip happens inside the skill, before
  `ptp-change-selector` sees the argument.
- The footer obligation and the `telemetry.retentionDays` reader each exist in exactly one place, in
  the substrate, and are cited rather than copied.

## Non-goals

- **No methodology change of any kind.** Not to the two headline numbers, not to the banned
  subtraction, not to the footer contents, not to the pruning candidate rule, not to `N`, not to a
  tie-break, not to a verdict string. Reference **retargeting** is not a methodology change and is the
  only class of wording change permitted (see `design.md`).
- **No edit to `README.md`, the version history, or either `.claude-plugin/*.json`.** Documentation
  surfaces are `0044_09_telemetry-router-and-docs`'.
- **No edit to `skills/ptp-telemetry/SKILL.md`'s frontmatter `description`.** Nine slices rewriting
  one string is a nine-way collision; `0044_09` reconciles it once, and the retained headings keep every
  reader correctly routed in the interim.
- **No restructuring of `skills/ptp-change-selector/SKILL.md` or `skills/ptp-config/SKILL.md`.** Their
  section numbers, their prose and — for the selector — its §Role B entry are untouched. The only
  edit either receives is the skill name inside an anchor citation `0044_01` placed there, which this
  slice's move would otherwise strand.
- **No renumbering** anywhere — not in the monolith, where `## 22.` and `## 23.` keep their numbers,
  and not in the new skill, which keeps §16–§21 exactly as `0044_01`'s frozen-numbering rule requires.
- **No move, edit, or restatement of any `class=substrate` region**, including §17.0–§17.2 and §19's
  footer obligation, which sit visually inside the range this slice empties.
- **No edit to §22 or §23**, which `0044_07` and later slices own — this is why the pointer-stub
  design exists at all.
- **No deprecation of `/ptp:telemetry report`.** Both front doors are permanent.
- **No further decomposition** — retention does not get its own skill.
- **No `analyze` change**, and no relaxation of any `analyze`-versus-`report` contrast.
- **No spec MODIFY or REMOVE.** ADDED requirements only.

## Alternatives considered

**A — new skill + new command, router arm delegates, monolith keeps §§16–21 as stubs, numbering
preserved on both sides (chosen).** Risk: low. Effort: high in volume, low in judgment.
Reversibility: total — nothing executable changes and no telemetry data is touched. Blast radius:
six files, zero behaviour — four rewritten and two one-line anchor-citation corrections. It is the only option that solves both reference-breakage directions
without editing a single referring site: inbound `§17.4` references (from §23, from the hard-rules
bullets, from the spec) resolve because the number is preserved in the new skill and the stub names
that skill, and outbound references leave by **anchor** where `0044_01` gave the target one and by
the anchor this slice **adds** where it did not — never by number, because the sections they
name are being re-homed by eight concurrent siblings. It renumbers nothing anywhere, which is what
keeps it collision-free. Cost: six headings and ~35 lines of stub survive in a file the epic is
shrinking by ~600, and the "verbatim" claim needs an exhaustively enumerated exception list to be
checkable.

**F — number the new skill's sections from 1 (`n − 15`), publishing a mapping table in the stub.**
The tidier-looking option, and the one an earlier draft of this slice chose. **Rejected: it
contradicts `0044_01`**, whose frozen-numbering requirement states that an extracted leaf's skill
*preserves the leaf's subsection numbering*, precisely so the ~250 unedited `§N` citations in
`scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` — which cite `§17.5`, `§18.2`,
`§19.4`, `§20.4` and `§21.x` directly — still resolve to the same content after the move. It also
manufactured a `§3.2` collision (the substrate's `phase` enumeration versus a renumbered
`tool_class` sub-table) that preserved numbering does not have.

**B — delete §§16–21 outright and rewrite every referring site.** Rejected. It looks cleaner only if
you ignore who else is editing: it would require touching §23 — which `0044_07` is concurrently
**moving** — plus four hard-rules bullets that neighbour `analyze` bullets, plus the spec, turning a
self-contained slice into a nine-way merge problem. Reversibility is poor for the same reason: an
unwind would have to re-litigate edits that landed in three other slices' files. It buys nothing a
stub does not.

**C — skill only, no standalone command.** Rejected, and it is the closest call: one file instead of
two, and the two-front-door drift risk disappears entirely. It loses because the epic's shape is one
skill **and** one command per subcommand, because a skill with no command is reachable only through
the router the epic is thinning, and because making this one leaf the odd one out is a worse outcome
than a drift risk that is already closed **structurally** — both front doors are wrappers over one
skill and neither parses anything, so drift would require deliberately adding a parser to a wrapper.

**D — move the report material into the command file, no skill.** Rejected outright. Command files in
this repo are thin wrappers by contract (`commands/telemetry.md` says so in its own text); 723 lines
of normative methodology in a command inverts every other ptp surface and leaves the router arm with
nothing to delegate to.

**E — split §§16–21 further, e.g. a separate retention skill.** Rejected as over-decomposition.
Retention is 73 lines that exist only as an effect of `report`; separating them puts the contract's
one irreversible deletion an extra hop from the only command that triggers it, and needs a second
stub for no reader benefit.

## Design

**Shape.** One skill, two front doors, six retained headings in the monolith.

```
  /ptp:telemetry-report  ──┐
  (commands/telemetry-report.md)
                           ├──► skills/ptp-telemetry-report/SKILL.md
  /ptp:telemetry report  ──┘    (§16, §17.3–§17.7, §18, §19.1–§19.5, §20, §21 — numbers preserved)
  (commands/telemetry.md, Step 2)    │  cites by anchor, never by number
                                     ▼
                          skills/ptp-telemetry/SKILL.md  (substrate: config incl.
                          telemetry.retentionDays, store layout, ledger, spans.csv,
                          §17.0–§17.2, §19's footer obligation, the Codex contract)
```

**The four permitted classes of edit to the moved prose.** Everything else is preserved word for
word; naming them exhaustively is what makes "verbatim" a checkable claim rather than an intention:
(1) outbound cross-reference retargeting — to the substrate **anchor**, `0044_01`'s where it gave the
target one and this slice's own where it did not; the number is dropped;
(2) the footer's shared rationale cited from the substrate obligation instead of restated, and the
same for §17.0–§17.2 wherever the moved prose leaned on them; (3) scope-word rebinding — "this
skill", "§16–§21", "elsewhere in this skill"; (4) two new parent headings, for the new skill's §17
and §19, since their pre-split parents' own content is substrate and stays behind. **No section or
subsection is renumbered** — internal cross-references between the moved sections are therefore
preserved byte-identically, which is one whole class of transcription error this slice cannot make.

**Reference retargeting is not a methodology change**, and this is where the slice's OUT-of-scope
boundary actually runs. The footer's Codex line asks whether *"the installed
`skills/ptp-telemetry/SKILL.md` carries a Codex telemetry contract"*; after the split the same
question is asked of the substrate skill **by name**. The predicate, the two independent inputs, all
seven table rows, and every verdict string are untouched — only the file the question points at is.

**Why outbound references leave by anchor or title and never by number.** §§16–21 reference twenty
sections that stay behind or move to sibling skills. Eight siblings are re-homing those sections right
now, so any number written here would rot — and `0044_01`'s leaf reference contract makes the anchor,
not the number, the cross-file citation form. Where `0044_01` gave the target an anchor
(`config-resolution`, `store-layout`, `ledger-record`, `append-protocol`, `gate-ordering`,
`write-point-codex-exec`, `receiver-two-appends`, `otel-attribute-mapping`, `tool-class-mapping`,
`ledger-join`, `export-methodology`, `raw-store-immutability`, `export-scope`, `status-methodology`,
`banned-subtraction`, `aggregate-work-time`, `elapsed-wall-time`, `data-quality-footer-obligation`,
`analyze-methodology`) the citation names it — including `§23`, which is cited as
`` `ptp-telemetry` [analyze-methodology] `` and **never** as `ptp-telemetry-analyze`, because §23 is
still in the monolith when this slice applies and this slice depends on `0044_01` alone. Where
`0044_01` gave no anchor — §3.2's `phase` enumeration, §10.1,
§10.2, §10.5, §11.4 — **this slice adds the anchor**, since `0044_01` anchors a subsection once it has
a cross-file citer and this slice is that citer, and LR-3 offers no by-title alternative. Five comment
lines and five registry rows, adding no prose, idempotent by id so a sibling adding the same anchor
concurrently yields one sentinel rather than two. Section numbers appear in the new
skill only for its own sections.

**Why the headings stay in the monolith.** §23 (analyze), the `## Hard rules` bullets, and
`openspec/specs/telemetry/spec.md` all cite §16–§21 subsections by number, and `0044_01` requires a
retained heading at the original depth in every case. §17 additionally **must** keep its heading — it
is a leaf `##` containing substrate `###`s, the exact case `0044_01`'s retained-substrate-stub rule
governs — and §19 keeps its heading because the section itself is substrate.

**Router wiring.** `commands/telemetry.md` Step 2 is already the `report` step; it is modified **in
place** — no step is added, removed, or renumbered, so seven concurrent arm rewires do not fight over
the numbering. Step 1's dispatch sentence is amended for the `report` arm only.

## Risks & edge cases

- **A moved invariant is paraphrased "for clarity."** The likeliest defect in the slice. Handled by
  the five-class exception list, by per-task enumerations of what each section must still contain, and
  by a verification step that reads six invariant blocks against `git show HEAD:`.
- **`report` acquires the adjective "read-only" in a fresh frontmatter**, where it reads perfectly
  naturally. Handled by a hard rule in both new files, a spec scenario, and a `grep -n "read-only"`
  whose every hit must be about `status`, about `analyze`, or be the prohibition itself.
- **The two front doors drift.** Structurally closed: neither parses `write`; both pass `$ARGUMENTS`
  verbatim to one skill.
- **A pre-split `§17.4` stops resolving.** Handled by preserving the number in the new skill and
  naming that skill in the retained `## 17.` stub.
- **A substrate invariant is moved anyway**, because §17.0–§17.2 sit visually inside the section this
  slice is emptying. The likeliest boundary defect. Handled by per-task line ranges that exclude
  them, by a grep asserting the banned-invariant block and both headline-number subsections are
  **still in the monolith** and appear **nowhere** in the new skill, and by the anchor-citation rule.
- **A stale outbound `§10.2` survives the move and breaks when a sibling re-homes §10.** Handled by a
  verification grep: outside the `ptp-change-selector` citations, every `§N` in the new skill names
  one of its own sections (§16–§21).
- **`telemetry.retentionDays`'s forgiving reader gets duplicated into the new skill.** Handled by a
  grep confirming the key is *used* and its resolution *cited*.
- **`0044_01` has not landed** — the anchors and the footer obligation are uncitable, and the
  substrate/leaf boundary this slice cuts along does not exist. Handled by a Task-1 gate that
  **STOPs** rather than silently duplicating the rationale or guessing the boundary.
- **A pre-existing mis-citation in §16** — "the bounded retention deletion of §17", where retention is
  §21. Corrected to `§21` on the move and **recorded** in `tasks.md`, so a reviewer sees a deliberate
  fix rather than a transcription slip.
- **Concurrent edits to `commands/telemetry.md` and the monolith.** Handled by editing only
  `report`-owned lines, renumbering nothing, and leaving the shared frontmatter `description` to
  `0044_09`; the slice depends on `0044_01` and applies after it.
- **Empty / boundary behaviour is unchanged by construction:** the empty scope is still *stated,
  never zeroed*; the legacy-id scope still writes no `report.md` and says so; a scope with runs and no
  spans still reports ledger-window wall time with the footer naming the source.
- **Unhappy path:** the new skill is missing or fails to load. `/ptp:telemetry-report` writes nothing
  in any case, so there is no partial state to clean up; the failure is relayed and the command stops.

## Impact

- **Affected spec capabilities:** `openspec/specs/telemetry/spec.md` — **six ADDED requirements**, no
  MODIFY and no REMOVE. Every existing report requirement is behavioural and behaviour is unchanged,
  so none becomes false; ADDED-only also cannot collide with eight concurrent siblings editing the
  same capability. Explicitly **not** `openspec/specs/plugin-docs/spec.md` (documentation surfaces are
  `0044_09`'s) and **not** `openspec/specs/analyze/spec.md` (a different, name-colliding capability).
- **Backwards compatibility:** N/A — pre-production, and behaviour-preserving regardless.
  `/ptp:telemetry report` is unchanged and is not deprecated.
- **Telemetry:** none of its own. `/ptp:telemetry-report` has the same exemptions as
  `/ptp:telemetry`, which — because a direct invocation no longer sits under the router's blanket
  statement — its own command file states explicitly rather than inheriting: no
  `ptp-run-at-model`, no auto-start preamble, no ledger run, no branch guard, no `openspec validate`,
  no git write.
- **Docs:** none in this slice, by design. README, version history, and both manifests are
  `0044_09`'s single reconciliation.
- **Migration:** none. No telemetry data is read, written, moved, or deleted by this change.

## Success criteria

1. `/ptp:telemetry report [write] [selector]` and `/ptp:telemetry-report [write] [selector]` produce
   identical behaviour, and **neither** command file parses `write`.
2. `skills/ptp-telemetry-report/SKILL.md` contains §16, §17.3–§17.7, §18, §19.1–§19.5, §20 and §21
   with every report-owned invariant intact — verified by
   reading the `concurrency_factor` rules, the one-authoritative-set input rule, the nested-chain
   diagnostic, the
   seven-row Codex footer table, the three `N = 10` lists with their tie-breaks, the `(unclassified)`
   rule, and the two-condition pruning candidate rule against `git show HEAD:`.
3. `grep -rn "creates no file, modifies no existing file, and deletes only aged raw files"` hits
   `commands/telemetry.md`, `commands/telemetry-report.md`, and the new skill; `grep -rn "read-only"`
   across those three files yields only hits about `status`, about `analyze`, or the prohibition.
4. `skills/ptp-telemetry/SKILL.md` retains `## 16.`–`## 21.`; `## 17.` still holds §17.0, §17.1 and
   §17.2 **verbatim** under a `class=substrate` sentinel and `## 19.` still holds its footer
   obligation; `## 22.` and `## 23.` still carry those numbers; the file is roughly 2,890 lines, down
   roughly 570.
5. `grep -noE "§[0-9]+([.][0-9]+)?" skills/ptp-telemetry-report/SKILL.md` yields no number outside the
   new skill's own §16–§21 except the `ptp-change-selector` citations — and **no** `§17.0`, `§17.1`,
   `§17.2` or bare `§19`, since those are substrate and are cited by anchor. The check is
   **match-wise**, never line-wise: filtering whole
   lines would drop a line carrying both a correct `§17.4` and a stale `§10.2`.
6. The new skill **uses** `telemetry.retentionDays` and **cites** its resolution; the layered
   forgiving reader is not reproduced there.
7. `git status --short` — never `git diff HEAD --name-only`, which reports only tracked changes and
   would omit the two new files — lists exactly six paths: `commands/telemetry.md`,
   `commands/telemetry-report.md`, `skills/ptp-telemetry/SKILL.md`,
   `skills/ptp-telemetry-report/SKILL.md`, and the one-line anchor-citation corrections in
   `skills/ptp-config/SKILL.md` and `skills/ptp-change-selector/SKILL.md`. It lists **not**
   `README.md`, **not** either `.claude-plugin/*.json`, **not** anything under `scripts/`. The change
   folder does not
   appear because `/openspec/` is gitignored here, so the spec delta is confirmed by **reading the
   file**, never by the diff.
8. The eight travelling anchor ids — `report-methodology`,
   `report-selector-delegation`, `report-concurrency-factor`, `report-nested-chain-diagnostic`,
   `report-breakdowns`, `report-footer-items`, `report-write-posture`, `retention` — appear exactly
   once each in `skills/ptp-telemetry-report/SKILL.md` and no longer as sentinels in the monolith;
   `report-headline-numbers` is still in the monolith, reclassified `class=substrate`; every
   substrate anchor is untouched; each redirect stub carries a new `class=substrate` `*-stub`
   sentinel; the monolith's `## 0` registry is in exact bijection with its sentinels; and the new
   skill carries its own registry plus a **Substrate dependencies** list
   naming every substrate anchor it cites.
9. `npx -y openspec validate 0044_08_telemetry-report-leaf --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0044_08_telemetry-report-leaf\brainstorm.md`
- Implementation plan: `E:\git\AlmogMaayan\ptp\openspec\changes\0044_08_telemetry-report-leaf\plan.md`
- Surface read: `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` (§§16–21 in full, lines
  1644–2366; the frontmatter `description`; `## Hard rules`); `E:\git\AlmogMaayan\ptp\commands\telemetry.md`
  (all 114 lines); `E:\git\AlmogMaayan\ptp\skills\ptp-change-selector\SKILL.md` §Role B;
  `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md` (the report requirements at 2097, 2251,
  2327, 2428, 2450, 2513); `E:\git\AlmogMaayan\ptp\.claude-plugin\plugin.json` and `marketplace.json`;
  `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-07-30-0039_02_telemetry-analyze-subcommand\`
  (the house pattern, and the reference-by-title precedent).
- Active-change listing supplied inline by the `/ptp:plan-multiple` parent (part f): `npx -y openspec
  list` → "No active changes found."; `npx -y openspec list --specs` includes a `telemetry` capability
  (42 requirements). Nothing collides with this id.

Part of splitting "split the ptp-telemetry monolith into one skill + one command per subcommand" into
slices `0044_01_telemetry-substrate-core`, `0044_02_telemetry-status-leaf`,
`0044_03_telemetry-setup-leaf`, `0044_04_telemetry-start-leaf`, `0044_05_telemetry-stop-leaf`,
`0044_06_telemetry-export-leaf`, `0044_07_telemetry-analyze-leaf`, `0044_08_telemetry-report-leaf`,
`0044_09_telemetry-router-and-docs`. This slice depends on `0044_01_telemetry-substrate-core`.
