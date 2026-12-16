# TLDR — 0041_05_github-projects-write-path

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Implement the write half of the backlog store over GitHub Projects — a backend that
declares **`atomic: false`** and **`dependencyTracking: false`** against `0041_02`'s capability flags — by
supplying, as the substitute contract `0041_02` requires of a non-atomic backend, a fixed four-stage write
sequence whose **`status` write is last and is therefore
the single commit point**, an explicit journal that reports exactly which items and fields landed and
which did not, and a field-scoped re-read rule in place of whole-file read-modify-write.

## What changes

- **The backend declares its capabilities, and that is what licenses everything else.** `atomic: false` —
  no whole-document write exists at any layer — so Rule W + the journal + Rule R **are** the substitute
  contract `0041_02` obliges such a backend to supply. `atomic: false` is recorded on the **registered**
  backend, not only in the new skill, because `0041_02` reads an omitted declaration as `true`.
  `dependencyTracking: false` — no `dependsOn`,
  `dependencyEvidence`, or `dependencyRejected` is stored and **detection never runs**, so there is no edge,
  evidence, or rejection write anywhere in this slice, and `/ptp:backlog-edit`'s edge write point has no
  Projects counterpart — an edge-editing *request* is refused at the persistence step, non-silently, under the
  existing `refused` verdict. Neither flag is defined here; both are `0041_02`'s, which delegates that
  request-level outcome to this slice.
- **New skill `ptp-backlog-projects-write`** owning exactly the three rules the backend makes false and
  nothing else — write **ordering**, write **verification**, write **reporting**. Transport is
  `0041_03`'s, the field mapping `0041_04`'s, the interface and both capability flags `0041_02`'s; none is
  restated.
- **Rule W, four stages:** create the item → write its `id` → every remaining non-`status` field (title/body
  if changed, `notes`, `changeEpics`, `attributionWarnings`, `runBaseline`) → the single `status` write.
  The rule's cross-entry ordering clause is **vacuous here and kept only to keep the order total**: with
  detection never running, no operation writes to a second entry. **Primary
  write first; `status` last**, with one justification stated once: `status` is the only field that
  *publishes a transition* in the state machine, so an entry never advertises a state its supporting fields
  do not yet back. (Not "the only field any decision procedure reads" — `runBaseline` is read too, which is
  why decision-bearing payload fields land first.) Verified against every operation that writes `status` —
  `status`-last is better or equal in all five, and strictly better in three.
- **The status-commit invariant replaces atomicity:** no `status` write is dispatched until every payload
  row has reached its intended value (landed, verified by re-read, or already-identical — a skipped row's
  value is already correct). So a partial failure **never advances an entry's status**, and a committed-partial
  state is unreachable — a derivation from there being at most one `status` write per operation, pinned
  by a backstop refusal of any operation that would write `status` on two entries.
- **Rule R, two re-reads and deliberately no third:** a pre-dispatch snapshot every decision binds to,
  plus a pre-write field check on the **three** merge-written collection fields this backend stores —
  `changeEpics`, `attributionWarnings`, `runBaseline` (each lives in one serialized
  value, so appending is a field-scoped read-modify-write) — and on `status`. The outright-set scalars are
  excluded with the reason recorded; the three dependency collections are **unmapped**, a different bucket
  from *unchecked*. Stated plainly as a detector, not a lock — the TOCTOU window is
  acknowledged, not papered over.
- **The write journal:** one row per planned write; six exhaustive outcomes (`landed`,
  `landed (verified by re-read)`, `skipped-identical`, `failed`, `not-dispatched`, `unresolved`); fail-stop;
  six verdicts (`complete`, `refused`, `uncommitted-partial`, `uncommitted-partial (orphan item)`,
  `unresolved-create`, `unresolved-commit`), with `committed-partial` absent by derivation. No compensating
  writes ever, on three independent grounds.
- **Ambiguity is resolved by re-read, never by retry** — exact precisely because every *field* write sets
  one field of one item, so long as that field can be read; when the verification read itself cannot be
  completed the row is `unresolved`, and at the commit write that is its own verdict `unresolved-commit`.
  **W1 is the stated exception:** a create has no field and no node id to re-read and
  must not be retried, so an ambiguous create gets a bounded read-only board scan, and an indeterminate scan
  yields `unresolved-create` — the one place the design admits it cannot give an exact answer. Cost is
  reported, not capped.
- **Re-run asymmetry stated:** re-running `/ptp:backlog-edit` converges; re-running `/ptp:backlog-add`
  does not (fresh id, second item), so a failed add is never re-run — it is repaired against the named
  orphan: once the `id` write landed, by restoring the not-landed payload fields and *then* setting
  the card's `Status` on the board — in that order (on the rescoped ground that a `pending` card published
  first can be taken before its payload is there; the original "without the edges meant to hold it back"
  ground is moot with no dependency tracking), and by hand because the inherited command contract's
  status repair covers an out-of-enum status, not an absent one; via the manual set-the-`id`-or-remove-the-card
  repair when that write was rejected (with no `id` the item is unaddressable and every backlog write is
  refused); and, when the `id` write's outcome is *unknown*, by asking the user to inspect the card first,
  since asserting either state would over-claim.
- **Three JSON-only invariants resolved rather than silently inherited:** canonical ordering survives
  per field value but not per document; unknown-key preservation becomes vacuous and thereby *stronger*;
  an empty value is written as a field-value clear, not an empty string.
- **The board's new hazard gets a usable refusal:** a hand-added card with no `id` correctly blocks every
  write, and the refusal must name the card and both repairs — a correct refusal the user cannot act on
  is a lockout in practice.
- **Both commands change in exactly one step each** (persistence), and persistence has exactly three
  dispatch shapes across the two write points these commands perform (`add-entry`, `edit-entry`): the add, an
  outright-set field edit, and a guarded `status` transition with its
  `runBaseline` clear. The other four of `0041_02`'s six write points exist here too, owed in full, and are
  `0041_06`'s to wire. All four status guards, the transition
  table, the additive-only prohibitions, and the report obligation apply
  unchanged and are never restated; the **detection contract does not apply at all**. The JSON backend's
  one-write invariant stays verbatim, and its own dependency tracking is untouched.

## Surface area

**Files**
- `skills/ptp-backlog-projects-write/SKILL.md` — added — the declared capability profile
  (`atomic: false`, `dependencyTracking: false`) and the substitute contract it obliges: Rule W, the
  status-commit invariant and its
  backstop refusal, Rule R, the write journal and verdicts, the retry/ambiguity rule, the three resolved
  JSON-only invariants, the id-space refusal. Plus the moot-clause record — what the non-tracking
  declaration removes — so nothing reads as deferred rather than out of scope.
- `commands/backlog-add.md` — modified (one step) — step 4.5 persistence becomes backend-selected; the
  new entry's `pending` status becomes the commit write.
- `commands/backlog-edit.md` — modified (one step) — step 4.7 persistence becomes backend-selected; every
  `runBaseline` clear is a payload write preceding the commit.
- `skills/ptp-backlog/SKILL.md` — modified — one added pointer sentence, plus the **`atomic: false`**
  declaration on this backend's registry row if that is the site `0041_02`/`0041_04` landed for it (otherwise
  the declaration goes on `0041_04`'s backend store skill — task 1.4a decides); the one-write invariant,
  the canonical-write rules, the guards, and the transition table are untouched.
- `openspec/changes/0041_05_github-projects-write-path/specs/backlog/spec.md` — added — **thirteen** ADDED
  requirements, the capability declaration first; no existing requirement rewritten. Moves to
  `specs/backlog-github-projects/spec.md` unchanged if that is where `0041_04` put the backend capability
  (task 1.5).
- `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — catalog entry,
  quick-reference line, patch version bump.

**Classes / components**
- None. One new prose skill; no workflow, no script. `ptp-change-selector`, `ptp-run-at-model`,
  `ptp-branch-guard`, `ptp-codex-mode`, `ptp-parallel-fanout`, `ptp-backlog-run`, and
  `ptp-backlog-continue` are referenced, never modified.

**Methods / functions**
- None.

**Models / data**
- No schema change, no new entry field, no `version: 2`, and no new config key (`backlog.system` is
  `0041_01`'s). Existing fields gain Projects-side write rules only, and the thirteen recognized fields fall
  into **four** buckets here: the **three** collection fields
  (`changeEpics`, `attributionWarnings`, `runBaseline`) are merge-written and pre-write-checked; `status` is
  the commit field; `title`,
  `description`, and `notes` are outright-set and unchecked, as is `id`; and **five are never written here at
  all** — `dependsOn`, `dependencyEvidence`, and `dependencyRejected` (not stored on this backend) plus
  `createdAt` and `updatedAt` (board-owned stamps, so the core's bump-`updatedAt` obligation is discharged by
  the board) — never written, so not merely unchecked. An empty value is
  written as a field-value clear.
