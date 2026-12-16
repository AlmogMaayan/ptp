# 0044_09_telemetry-router-and-docs

## Why

Slices `0044_01`–`0044_08` move seven subcommands out of the `ptp-telemetry` monolith into their own
command+skill pairs, but leave the front door (`commands/telemetry.md`), the emptied substrate skill,
and every piece of user-facing documentation describing the *old* shape. Until one pass converges
them — and proves every surviving reference still resolves (181 hits across 21 files at the epic's
start, plus whatever the eight leaf slices added) — the split is half-landed and the repo
documents a structure it no longer has.

## What Changes

- `commands/telemetry.md` is reduced to a **thin router**: a pointer table naming the seven leaf
  commands and leaf skills plus the substrate skill, a uniform verbatim argument pass-through, and
  only those invariants that belong to the front door itself. Its ~70-line per-subcommand
  `## Hard rules` block is removed.
- **`/ptp:telemetry` is KEPT, not deleted** — the surviving router keeps ~40 hardcoded remediation
  strings in `scripts/ptp-otel-sink.js`, README, and `skills/ptp-change-selector`'s Role-B name
  `/ptp:telemetry report` valid unchanged, lets referrers migrate incrementally, and keeps a
  seven-member family discoverable.
- `skills/ptp-telemetry/SKILL.md` **keeps** every redirect stub and retained-substrate stub the leaf
  slices left behind — `0044_01`'s frozen-numbering rule is two-part, and the stub is the half that
  keeps ~254 `§N` citations in the two bundled executables resolving with zero script edits. This
  slice **normalizes** them (one uniform shape, one owner each), adds one consolidated
  *retired-section map* as a single top-of-file index over them, prunes `## Hard rules` to substrate
  bullets, re-partitions `## Purpose` and `## Hard rules` per `0044_01`'s explicit hand-off, and
  rewrites the YAML `description` to describe substrate only.
- `README.md` learns the new shape in three places: the `### Telemetry` section, the `## Skills`
  table (one rewritten row + seven new rows), and the quick-reference card (which also gains the
  `analyze` line it has been missing since 0.2.19).
- The cross-file **anchor** citations whose target moved into a leaf are repointed by *skill name*
  (the anchor id itself is carried unchanged into the leaf by `0044_01`'s reference contract). The
  two bundled executables are not touched — they are a closed `§N` exemption whose citations resolve
  through the retained stubs.
- The epic's single version bump: `0.2.23 → 0.2.24` in both manifests, one README version-history row.
- A closing **consistency sweep** dispositions every hit the sweep grep returns *at close* — a
  superset of the epic's opening 181-hit / 21-file baseline, since each leaf slice added references of
  its own — and re-runs
  `npx -y openspec validate --strict`.

## Context

The telemetry front door lives in `commands/telemetry.md` (114 lines). Only ~20 of those lines
dispatch; the rest is a `## Hard rules` block restating per-subcommand behavior that, after this
epic, is owned by seven leaf skills — `export` takes no flag, `report` deletes only aged raw files,
`analyze` takes no selector, `setup` writes only on confirmation, `status`'s four-check Codex
preflight. Keeping that block would recreate exactly the duplication the epic exists to remove.

The substrate skill `skills/ptp-telemetry/SKILL.md` (~3460 lines, §0–§23 after `0044_01`) is cited
from outside through two distinct mechanisms, and this slice must not confuse them:

- **Anchor citations.** `0044_01` converted every cross-file `§N` citation in `ptp-run-at-model`,
  `ptp-codex-mode`, `ptp-config`, and `commands/telemetry.md` to the anchor form
  `` `ptp-telemetry` [anchor-id] `` — 15 conversions in those four files plus six added sites in
  `ptp-config`, `ptp-full-apply`, and `ptp-change-selector`, 21 sites over six cited-file locations in
  all — and **LR-3** makes the anchor the only permitted
  cross-file citation form. Those are the citations this slice repairs: where a leaf slice carried an
  anchored section away, the *skill name* changes and the *anchor id* does not.
- **`§N` citations inside the two bundled executables.** `scripts/ptp-otel-sink.js` (159) and
  `scripts/ptp-telemetry-analyze.js` (95) are a **closed, named exemption** under LR-3: they keep
  `§N` and are never edited, because `0044_01`'s frozen-numbering-plus-stub rule keeps their headers
  correct. This slice inherits that exemption rather than relitigating it.

Some anchored sections stay in the substrate and some moved into leaves, so the repair is not a
mechanical pass — it is the moment those anchor citations either keep resolving or silently stop.

At the epic's start — the **pre-split baseline**, not the set this slice sweeps — `ptp-telemetry` /
`/ptp:telemetry` appeared **181 times across 21 files** — `agents/*.md`,
`workflows/ptp-full-apply.js`, both `scripts/*.js`, nine other skills, four other commands, and
`README.md`. Nothing in the epic so far has verified that set; this slice is where "behavior
preserving" stops being a claim and becomes a checked list.

## Goals

- `/ptp:telemetry <sub>` continues to work for all seven subcommands, dispatching to the **same leaf
  skill** the corresponding leaf command dispatches to — one implementation behind two front doors.
- `commands/telemetry.md` states no per-subcommand methodology; every rule it drops is provably
  present in a leaf.
- `skills/ptp-telemetry/SKILL.md` contains substrate content plus the leaf slices' stubs and nothing
  else, section numbers unchanged, with one retired-section map indexing every stub — and the three
  **retained-substrate stubs** (§12, §13 ⊃ §13.2, §17 ⊃ §17.0–§17.2) still holding their substrate
  subsections verbatim. §12.1 is the one conditional case: `0044_06` may legitimately have relocated
  its four clauses into the rest of the substrate and pointed §12's provenance map at them, so §12.1
  is verified as *present-or-mapped*, never as unconditionally present.
- A reader of `README.md` can find the router **and** all seven leaf commands from the Telemetry
  section, the Skills table, and the quick-reference card.
- Every hit the closing sweep returns is dispositioned in writing — unchanged-and-still-resolving, or
  repointed. The count is **recorded, never asserted in advance**: the 181/21 baseline predates seven
  leaf commands and seven leaf skills that did not exist when it was taken.
- Every obligation `0044_01` explicitly deferred to this slice is discharged: the frontmatter
  `description`, and the re-partitioning of the two unnumbered sections (`## Purpose`,
  `## Hard rules`) that `0044_01` left outside its anchor partition.
- `npx -y openspec validate 0044_09_telemetry-router-and-docs --strict` passes, and the `telemetry`
  capability validates.

## Non-goals

- **Deleting `/ptp:telemetry`.** Explicitly out of scope; the router survives (see *Alternatives*).
- **Any methodology change.** No subcommand's behavior, posture, output, gate, or wording of a
  behavioral rule changes. This slice moves text and fixes pointers.
- **Renumbering `skills/ptp-telemetry/SKILL.md`.** Surviving section numbers are frozen.
- **Deleting the leaf slices' stubs.** `0044_01`'s LR-5 and its `## Hard rules` frozen-numbering
  bullet make the stub half of the compatibility guarantee, and `0044_02` ships it as a live spec
  requirement (*A relocated section keeps its number and leaves a pointer stub*). Deleting the stubs
  would falsify that requirement and strand ~254 `§N` citations in two shipped executables. The
  stubs are normalized and indexed here, never removed.
- **Editing `scripts/ptp-otel-sink.js` or `scripts/ptp-telemetry-analyze.js` in any way** — including
  their `§N` header citations. LR-3's exemption is closed and this slice honours it. (`0044_05`
  re-points two `§14.x` code comments in `ptp-otel-sink.js`; that is `0044_05`'s edit, not this
  slice's, and it is why this slice's byte-identity assertions are hunk-scoped rather than
  whole-file.)
- **Rewriting the ~40 `/ptp:telemetry <sub>` strings in `scripts/ptp-otel-sink.js`** (or any other
  Class-B referrer) to leaf-command spellings. They stay byte-identical.
- **Creating, renaming, or editing any leaf command or leaf skill's behavioral content.** The only
  permitted leaf edit is adding a hard rule this slice finds homeless while emptying the router.
- **Splitting `§22`** (the Codex ingestion layer) across the substrate and the setup leaf.

## Alternatives considered

**A — Delete `/ptp:telemetry` entirely, leaving only the seven leaf commands.** Cleanest end-state on
paper. Rejected on measured cost: `scripts/ptp-otel-sink.js` hardcodes ~28 `/ptp:telemetry <sub>`
occurrences in user-facing remediation strings, README carries 39 telemetry mentions,
`skills/ptp-change-selector/SKILL.md` names `telemetry report` in its Role-B consumer list, and
`commands/config.md` / `skills/ptp-config/SKILL.md` point users at `/ptp:telemetry setup` from six
places. Deleting the door invalidates all of them **simultaneously**, converts a documentation slice
into a ~70-edit rewrite of a shipped script's output (a behavior change), and destroys the only index
of a seven-member family. Blast radius: repo-wide. Reversibility: poor.

**B — Keep the router thin (chosen).** Blast radius: two files rewritten, five citations repointed
plus one (`commands/telemetry.md`'s `[report-methodology]`) subsumed by the router rewrite itself,
README updated. Every existing caller keeps working byte-for-byte; the substrate skill keeps the name
`ptp-telemetry` so no substrate referrer moves at all; referrers may migrate to leaf spellings later,
individually, on their own merits. Reversibility: high — the router is ~40 lines of pointer table.

**C — Keep the router *and* keep its hard-rules block as a "quick reference".** Superficially the
safest (nothing is lost). Rejected as the worst option: it is the duplication the epic exists to
remove, and the duplicate that users read first is the one that wins arguments it should lose. Two
copies of `export` takes no flag will drift.

**C1/C2 (sub-alternatives for the substrate stubs) — renumber to a gapless §1…§N, or delete the stubs
now that the split has landed.** Renumbering was rejected because it breaks *every* surviving citation
and does so invisibly (`§15` would still resolve — to the wrong section); silent wrongness beats a
broken link only in the wrong direction. **Deleting the stubs was rejected on cross-slice grounds**
that were settled after this slice was first drafted: `0044_01`'s frozen-numbering rule is explicitly
two-part (numbers never move **and** every extracted leaf leaves a numbered redirect stub), the stub
is what lets `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` keep ~254 `§N`
citations unedited, `0044_01`'s LR-5 additionally requires §12/§13/§17 to be *retained substrate
stubs* holding live substrate subsections, and `0044_02` ships the stub as a spec requirement. An
earlier draft of this slice read `0044_06`'s "`0044_09` can shrink or remove the stub" as licence to
delete; it is licence to **shrink and normalize**, which is what this slice does. Chosen: keep every
stub, normalize their shape, and add one consolidated retired-section map as the single index over
them.

## Design

**Dispatch mechanism.** A Claude Code slash command cannot invoke another slash command, so the router
does not forward to `/ptp:telemetry-status`; it invokes the **leaf skill** `ptp-telemetry-status` via
the Skill tool — exactly what the leaf command `/ptp:telemetry-status` does. Both front doors converge
on one skill, which is why no drift between them is possible. The router says this explicitly.

**Argument handling collapses from two special cases to one rule.** Today step 2 knows `report` strips
a `write` keyword before the selector and step 3 knows `analyze`'s argument is not a selector. Both
facts move to their leaves. The router's rule becomes: *pass the remainder of `$ARGUMENTS` through
verbatim — unparsed, unreordered, unexpanded.* One rule that stays correct when an eighth subcommand
appears.

**What the router keeps** (all front-door concerns): the seven-row pointer table plus the substrate
row; dispatch-and-STOP; the omitted-argument ⇒ `status` default; unsupported subcommand ⇒ report,
write nothing; verbatim pass-through; the front-door invariants (no branch guard, no `openspec
validate`, no git write, no `ptp-run-at-model` auto-start preamble — which is what keeps a `status`
check from starting a process); one line noting `/ptp:telemetry analyze` is not `/ptp:analyze`
(a *routing* hazard, so a signpost at the door is a dispatch concern); and the never-restate rule.

**What it drops, and where each rule must be provable** — `export`'s no-flag/global/refuses-while-live
rules → `ptp-telemetry-export`; `report`'s write posture, `write` keyword, no-added-grammar,
never-conflated figures and mandatory footer → `ptp-telemetry-report`; `analyze`'s
creates-nothing/deletes-nothing/no-selector rules and the full collision statement →
`ptp-telemetry-analyze`; `setup`'s confirm-first posture → `ptp-telemetry-setup`, while its
separately-consented Codex step → substrate `§22.3`, which `0044_03` left uncarved and which the
setup leaf reaches by anchor; `status`'s read-only posture, Codex preflight, never-creates-the-store →
`ptp-telemetry-status`; "Codex telemetry adds no ptp gate" → substrate §22 and `ptp-codex-mode`.

**Substrate stub normalization.** Stubs are kept, not stripped. Section numbers are **frozen**, and a
stub — not a gap — is what marks a moved section, because the gap alone would strand the two bundled
executables' `§N` citations. Two stub shapes exist, both defined by `0044_01`: the **redirect stub**
(heading + number + one pointer line, for a leaf section with no substrate subsection inside it) and
the **retained-substrate stub** (heading + number + its substrate subsections verbatim + one pointer
line, for §12 ⊃ §12.1, §13 ⊃ §13.2, §17 ⊃ §17.0–§17.2). This slice trims each to that shape, gives
each exactly one named owner, and adds one consolidated retired-section map near the top as the index
over them. `§15` (auto-start preamble) and `§22` (Codex ingestion) stay in the substrate — neither is
a subcommand behavior, and `§22.3` is *referenced* by the setup leaf rather than absorbed (`0044_03`
settled this, procedure included), so `ptp-codex-mode`'s five `§22.x` anchor citations need no edit.

**Citation repair.** The repair set is the **anchor** citations `0044_01` created whose target a leaf
slice then carried away: only the *skill name* changes, the anchor id is carried into the leaf
unchanged. `[telemetry-env-keys]` (§13.2) and `[raw-store-immutability]` (§12.1) are **not** repaired
— those sections stay substrate — and neither are `ptp-codex-mode`'s six anchors or
`ptp-run-at-model`'s `[auto-start-preamble]` / `[preamble-readiness-bound]`. The exact repair set is
read from the shipped tree at apply time (`design.md` §5), never from this list.

**Docs.** README's `### Telemetry` heading gains a router↔leaf mapping table (behavior bullets stay,
each naming its leaf); the `## Skills` table's single `ptp-telemetry` row is rewritten to substrate
only and seven leaf rows are added; the quick-reference card lists the router plus all seven,
including the `analyze` line missing since 0.2.19. The substrate skill's YAML `description` and the
router's frontmatter `description`/`argument-hint` are rewritten once, here, because eight writers
editing one YAML string would conflict.

**Version bump.** Repo convention (verified across `be255ab`, `c8981ee`, `ad86010`) is one bump per
shipped epic in `.claude-plugin/plugin.json` **and** `.claude-plugin/marketplace.json`, plus one
README version-history row. Nine slices, one bump — owned by the last slice, written idempotently
(reconcile to one row at one version rather than blindly bumping).

## Risks & edge cases

- **A rule dropped from the router has no home in any leaf** — a silent behavior regression. Handled
  by a per-rule task: locate the rule in its leaf *before* deleting it from the router; if it is
  absent, add it to the leaf (the one permitted leaf edit) rather than keeping it in the router.
- **A leaf slice ships a different filename than assumed** (`telemetry-status.md` vs something else).
  Handled by building the pointer table from a directory listing of what actually exists, never from
  the plan; a table naming a nonexistent file is worse than no table.
- **Silent mis-resolution after renumbering.** Prevented by the frozen-numbering non-goal; the sweep
  greps for `ptp-telemetry` §- and anchor citations and checks each target still exists.
- **A retained-substrate stub is trimmed as if it were a redirect stub**, deleting §12.1, §13.2, or
  §17.0–§17.2 — live substrate that §9.6, §10.4, §15.2, and §23 all depend on normatively. This is
  the most damaging mistake available in this slice, because it looks like tidying. Handled by
  naming the three sections explicitly in `design.md` §3.1, by an unconditional assertion that
  §13.2 and §17.0–§17.2 still exist, and by a separate present-or-mapped assertion for §12.1 that
  distinguishes `0044_06`'s legitimate per-clause relocation from an accidental deletion.
- **`0044_08` renumbers `report` to §1–§6** rather than preserving §16–§21, so the retired-section
  map's rows and any repointed citation's target number must be read from the shipped leaf.
- **A leaf slice did not land** when this slice runs. The pointer table would name a missing file:
  the first task is a precondition check that all seven leaf pairs exist, and it stops rather than
  writing a table of dangling pointers.
- **Double version bump / two history rows** if a prior slice bumped. Handled by writing the bump task
  as a reconcile-to-one, not an unconditional increment.
- **Boundary case — an unsupported subcommand.** The router must still report it and write nothing;
  this is one of the few behaviors the router itself owns and must survive the rewrite verbatim.
- **Empty case — `/ptp:telemetry` with no argument.** Must still mean `status`; a dispatcher-level
  default no leaf can own.
- **Nothing concurrent, nothing networked, no data integrity surface.** This slice edits prose and two
  manifest version strings; there is no runtime failure path to handle.

## Impact

- **Spec capability:** `telemetry` only (`openspec/specs/telemetry/spec.md`, 42 requirements). Four
  requirements are **added** — they state where behavior is documented and that the router survives —
  and **one is modified**: *A seventh /ptp:telemetry subcommand named analyze exposes the analysis
  engine*, which today pins two properties of the pre-split router that this slice deliberately
  changes — that the `export` no-flag parenthetical in `argument-hint` is "preserved verbatim", and
  that `analyze` appears in a **Step-1 enumeration** of accepted subcommands. The router's
  `argument-hint` drops both per-subcommand parentheticals (they become leaf facts) and its step 1
  reads the **pointer table** rather than an inline enumeration, so the requirement is amended to the
  router shape rather than left contradicting the shipped file. A **second** modification may prove
  necessary at apply time: the live requirement *A /ptp:telemetry command exposes a read-only status
  subcommand* still asserts the router "invokes the `ptp-telemetry` skill", which stops being true
  once the router dispatches to leaves. `tasks.md` 7.1c decides that one against the live spec first —
  a no-op if `0044_02` archived carrying the amendment, an archive-ordering **hand-off dependency** if
  `0044_02` carries it unarchived, and a second `MODIFIED` entry **in this delta** if no one carries
  it. Exactly one live-spec amendment must exist either way. No requirement is removed, and no
  *behavioral* rule changes — only where each rule is documented.
- **Backwards compatibility:** fully preserved by design. `/ptp:telemetry <sub>` keeps working;
  `ptp-telemetry` keeps its name; every Class-A and Class-B referrer is byte-identical.
- **Docs:** README in three places plus one version-history row; both plugin manifests to `0.2.24`.
- **Telemetry:** no behavior change to the telemetry system itself — no record, column, gate, store
  path, or posture moves.
- **Migration:** none required of users. Referrers may adopt leaf-command spellings later, per
  referrer, at their own pace.

## Success criteria

1. `commands/telemetry.md` contains a pointer table with seven leaf rows + the substrate row, and
   grep finds **no** per-subcommand methodology in it.
2. Every rule removed from the router's `## Hard rules` block is locatable in the named leaf.
3. `skills/ptp-telemetry/SKILL.md` has no renumbered section; every stub the leaf slices left is
   present, in one of the two `0044_01` shapes, with exactly one named owner; the three
   retained-substrate stubs still hold §12.1, §13.2, and §17.0–§17.2; one retired-section map indexes
   every retired §; and its frontmatter describes substrate only.
4. `README.md` names `/ptp:telemetry` **and** all seven `/ptp:telemetry-<name>` commands; the Skills
   table has one substrate row + seven leaf rows; the quick-reference card lists seven subcommands.
5. Re-running `rg 'ptp-telemetry|/ptp:telemetry'` repo-wide dispositions every hit into Class A/B/C/D,
   with Classes A and B untouched **by this slice's own hunks** (a prior slice's edit to the same
   file is not this slice's edit).
6. Every Class-C citation resolves: its anchor id exists as a sentinel in the skill it now names.
   Both bundled executables carry zero hunks from this slice.
7. `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` both read `0.2.24`, and README's
   version-history table has exactly one `0.2.24` row.
8. `npx -y openspec validate 0044_09_telemetry-router-and-docs --strict` exits clean.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0044_09_telemetry-router-and-docs\brainstorm.md`
- Current router: `E:\git\AlmogMaayan\ptp\commands\telemetry.md`
- Current monolith: `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md`
- Capability spec: `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md`

Part of splitting "split the ptp-telemetry monolith into one skill + one command per subcommand" into
slices 0044_01_telemetry-substrate-core, 0044_02_telemetry-status-leaf, 0044_03_telemetry-setup-leaf,
0044_04_telemetry-start-leaf, 0044_05_telemetry-stop-leaf, 0044_06_telemetry-export-leaf,
0044_07_telemetry-analyze-leaf, 0044_08_telemetry-report-leaf, 0044_09_telemetry-router-and-docs.
This slice depends on all eight prior slices — it is the final convergence pass.
