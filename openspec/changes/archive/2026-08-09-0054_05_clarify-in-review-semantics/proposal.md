# 0054_05_clarify-in-review-semantics

## Why

The backlog status `in-review` reads as "an automated code review is still outstanding", and five live
surfaces — two of them normative `SHALL`s — still say exactly that, even though an `in-review` epic's
`/ptp:review-full` has already converged and is re-proved from its `reviews/code.json` marker rather
than re-run. The status actually means *converged but not yet archived*, and this change makes every
live surface say so.

## What Changes

- `skills/ptp-backlog/SKILL.md` states, once and authoritatively, the distinction the repo relies on but
  never writes down: **`blocked` is missing the human verification; `in-review` is missing the archive** —
  and that an `in-review` epic's automated code review has already converged.
- `openspec/specs/backlog/spec.md`'s inherited clause "**`in-review` … SHALL have no performer in this
  version**" is retired; the spec names both performers instead.
- `openspec/specs/backlog-continue/spec.md`'s bare-flow step list stops mandating an unconditional
  `/ptp:review-full` drive for an `in-review` target and describes a **review gate** satisfiable by an
  eligible marker or by a converged `/ptp:review-full`, matching the marker-skip requirement already in
  that same file.
- `openspec/specs/plugin-docs/spec.md` obliges `README.md` to gloss the `In Review` board column and to
  describe `/ptp:backlog-continue`'s review step as a gate rather than as outstanding work.
- `README.md` gains that gloss at the board-setup step and a corrected `/ptp:backlog-continue` catalog row.
- The `description` frontmatter of `commands/backlog-continue.md` and
  `skills/ptp-backlog-continue/SKILL.md` stops advertising "run `/ptp:review-full` to convergence" as
  work an in-review target still owes.

The three capability corrections are carried by this change's **spec deltas** — two `MODIFIED`
restatements and three `ADDED` requirements, one per capability — and reach `openspec/specs/**` when
`/ptp:archive` syncs them.
No implementing agent hand-edits a main spec; only the four non-spec files above are edited during apply.

No executable behavior changes: no transition-table row, no runner or continue-flow step, no marker or
fingerprint rule.

## Context

`in-review` was introduced by `0046_01` as an enum value with no performer, given its two transitions by
`0046_03`, and its owning contract `skills/ptp-backlog/SKILL.md` (lines 135–139, 1341–1355, 1529–1556)
now defines it correctly as *converged but not yet archived*. The surrounding text did not keep up. The
consolidated spec `openspec/specs/backlog/spec.md` still carries the `0046_01` sentence at line 760
("**`in-review` SHALL be part of the enum and SHALL have no performer in this version.**") even though
line 338–339 of the same file declares that clause superseded and the requirement at line 1888 supplies
both performers. `openspec/specs/backlog-continue/spec.md` carries a comparable contradiction: lines
50–69 make `/ptp:review-full` conditional on marker ineligibility (the `0052_01` marker work), while
lines 377–380 still say the bare flow SHALL "drive `/ptp:review-full <change-id>` to its convergence
gate" for an `in-review` target.

The user-facing surfaces inherit the same defect. `README.md:245` describes `/ptp:backlog-continue` as
driving "`/ptp:review-full` then `/ptp:archive`"; the `description` frontmatter of
`commands/backlog-continue.md` (line 2) and `skills/ptp-backlog-continue/SKILL.md` (line 3) say the same.
`commands/backlog-continue.md`'s **body** (lines 120–123) already carries the marker-skip caveat, so the
two halves of one file disagree. Separately, `README.md:234` and the `plugin-docs` requirement that
mandates it (lines 398–437) present `In Review` as a bare column name with no gloss, so a first-time
reader learns the name and infers the wrong meaning from it.

The cost is not cosmetic. `blocked` and `in-review` are the two candidate statuses
`/ptp:backlog-continue` selects between, and an agent reading the wrong definition of `in-review` would
expect to re-run a review the marker exists specifically to make unnecessary.

## Goals

- A reader or agent consulting any live surface learns that `in-review` means converged-but-not-archived,
  and that the outstanding work is the archive, not a code review.
- The `blocked` / `in-review` distinction ("missing the human verification" vs. "missing the archive") has
  exactly one **author**, `skills/ptp-backlog/SKILL.md`. Other surfaces — the `backlog` spec delta and
  `README.md` — repeat the sentence, and are required to do so in the owner's terms with `ptp-backlog`
  named, so each repetition is an attributed summary rather than a second definition. What is ruled out is
  a second author or a variant framing, not repetition itself; a surface that merely pointed at the skill
  without saying what the distinction is would leave the misleading reading in place, which is the defect
  this change exists to remove.
- The `backlog` capability contains no live clause asserting `in-review` has no performer — carried by a
  `MODIFIED` spec delta, so it takes effect in `openspec/specs/backlog/spec.md` when `/ptp:archive` syncs
  this change.
- The `backlog-continue` capability's bare-flow prose is consistent with its own marker-skip requirement:
  the review step is a **gate**, satisfiable two ways — likewise carried by a `MODIFIED` spec delta.
- A reader building a board from `README.md` alone learns what the `In Review` column means.
- `npx -y openspec validate 0054_05_clarify-in-review-semantics --strict` passes.

## Non-goals

- **No rename of the `in-review` status.** The enum, the default option table, `backlog.statusOptions`,
  every transition row, and every user's board column keep their current names.
- **No board-transition change.** No row is added, removed, re-guarded, or re-performed.
- **No runner or continue-flow behavior change.** `/ptp:backlog-run` and `/ptp:backlog-continue` execute
  exactly the same steps after this change as before.
- **No marker or fingerprint work.** The eligibility predicate, the marker schema, the fingerprint scope,
  and the stage naming belong to sibling slices `0054_01`, `0054_02`, `0054_03`, and `0054_04`.
- **No restatement of the six-condition eligibility predicate.** The corrected surfaces name the gate at
  catalog altitude and cite `review-loop` / `backlog-continue` for the predicate.
- **No edit to `README.md:105`'s default-option mapping table** — a status→column-name mapping, not a
  semantic gloss (see *Alternatives considered*).
- **No rewriting of historical narrative**, e.g. `skills/ptp-backlog/SKILL.md:139`'s account of what
  `0046_01` did.

## Alternatives considered

**A. Correct the misleading text in place and single-source the new definition sentence — chosen.**
Retire the two contradictory `SHALL`s, add the gloss obligation to `plugin-docs` so the README fix
survives later rewrites, and author the blocked-vs-in-review distinction once in `ptp-backlog`.
*Risk:* low (prose only). *Effort:* low. *Reversibility:* total. *Blast radius:* docs and spec prose.
*Why it won:* it removes contradictions at their source instead of adding a further statement beside
them, and the `plugin-docs` obligation makes the README gloss durable rather than a single edit a future
rewrite can silently drop.

**B. Rename the status (`in-review` → `converged` / `awaiting-archive`).** The name is the root cause; a
correct name would need no gloss. *Rejected:* it is a breaking change across the status enum, the default
option table, the `backlog.statusOptions` configuration surface, every transition row and refusal message,
and every existing user's board column — squarely outside a documentation-only slice, and it would collide
with sibling slice `0054_02`, which is already renaming review **markers** to stages. The gloss buys most
of the clarity at none of the cost. *Tradeoff accepted:* the name remains mildly misleading on its own;
the gloss and the corrected surfaces carry the meaning.

**C. Add one status glossary to `README.md` and leave the rest alone.** Cheapest edit. *Rejected:* it
adds a sixth statement of the semantics without removing the two live normative contradictions, which are
the parts that mislead an **agent** rather than a human. A glossary a reader may never scroll to does not
repair a `SHALL` that says the opposite.

## Design

**Two kinds of work, and they are not performed by the same party.** The three capability corrections are
carried by this change's **spec deltas** and land in `openspec/specs/**` when `/ptp:archive` syncs them;
no implementing agent hand-edits a main spec, which this repository forbids. The four file edits below
are the whole of the apply-time work.

**Spec deltas (authored here; applied by `/ptp:archive`):**

- **`specs/backlog/spec.md`** — a `MODIFIED` restatement of *The backlog entry model is a versioned
  document read tolerantly from the store* in which the no-performer clause at line 760 of the main spec
  is replaced by a statement that `in-review` means converged but not yet archived, has one writing row
  and two leaving rows cross-referenced to the requirement at line 1888 that supplies them, and carries
  the distinction sentence's spec-level counterpart as a citation of `ptp-backlog`; plus an `ADDED`
  requirement fixing the definition, the single-authoring rule, and the history-is-not-a-live-claim rule.
- **`specs/backlog-continue/spec.md`** — a `MODIFIED` restatement of *The resume write reaches `done` from
  `in-review` under the same same-invocation proof` in which the bare-flow step at main-spec lines 377–380
  becomes "satisfy the review gate — an eligible `reviews/code.json` marker, or `/ptp:review-full` driven
  to its convergence gate", consistent with lines 50–69, with the scenario at 411–416 worded to match;
  plus an `ADDED` requirement stating the gate rule for every future statement of the flow.
- **`specs/plugin-docs/spec.md`** — a purely `ADDED` requirement: the board-setup material must gloss
  `In Review`; the backlog command catalog must describe `/ptp:backlog-continue`'s review step as a gate
  and must not present an automated review as work an `in-review` epic still owes. Neither existing
  requirement is modified, so no `MODIFIED` section is needed.

**File edits (four files, five edits), ordered owning-contract-first so no consumer cites a sentence that
does not yet exist:**

1. **`skills/ptp-backlog/SKILL.md`, the `in-review` definition paragraph (~line 135).** Add the
   authoritative distinction — `blocked` is missing the **human verification**, `in-review` is missing the
   **archive** — plus the fact that the automated code review has already converged for an `in-review`
   epic and is re-proved from `reviews/code.json` rather than re-run. Existing text at 135–139 and the
   transition-table note at 1352–1355 are unchanged apart from this addition; the historical sentence at
   line 139 stays (it narrates `0046_01`, scoped by tense).
2. **`README.md:234`** — gloss the column in the setup step.
3. **`README.md:245`** — reword the catalog row.
4. **`commands/backlog-continue.md:2`** — reword the frontmatter `description`.
5. **`skills/ptp-backlog-continue/SKILL.md:3`** — reword the frontmatter `description`.

Verification is an automated grep batch plus `openspec validate --strict` (`tasks.md` Task 8).

**Derivation order matters.** Edit 1 must land before edits 2–5, because `plugin-docs` already forbids
the README from introducing an obligation its owning skill does not state; the gloss the README carries
must be a citation of `ptp-backlog`'s sentence, not a new claim.

**Altitude rule.** Corrected surfaces say "the review gate, satisfied by an eligible convergence marker
or by a converged `/ptp:review-full`". They do **not** restate the six-condition eligibility predicate,
which `review-loop` owns and `openspec/specs/backlog-continue/spec.md` lines 50–69 already cite.

## Risks & edge cases

- **Restating a rule the owner does not state.** Mitigated by the derivation order above: the sentence is
  authored in `ptp-backlog` first, and every later surface cites it.
- **Frontmatter growth.** Both `description` strings are already long. The reword must *replace* words,
  not append; "satisfy the review gate" is shorter than "run /ptp:review-full to convergence".
- **Over-correcting into a false claim.** Saying the review is "never re-run" would be wrong — an
  ineligible marker means `/ptp:review-full` runs exactly as before. Every corrected sentence keeps both
  branches.
- **Concurrent siblings.** `0054_01` (marker specs) and `0054_03` (fingerprint scope) touch review-gate
  prose. This slice changes no mechanics and no predicate, only catalog-altitude description, so an
  overlap is a merge conflict at worst, never a contradiction.
- **Two changes carrying a `MODIFIED` restatement of the same requirement.** This slice's corrections ride
  on `MODIFIED` restatements of *The backlog entry model is a versioned document read tolerantly from the
  store* and *The resume write reaches `done` from `in-review` under the same same-invocation proof*. A
  `MODIFIED` delta replaces the whole requirement, so if a sibling slice restates either one, whichever
  change archives **second** silently overwrites the first's wording rather than merging with it — and
  because `/openspec/` is gitignored, no merge conflict will surface it. Mitigation: this slice's
  restatements alter exactly one paragraph each and reproduce everything else verbatim, so a diff of the
  restatement against the live requirement isolates the intended change; before archiving, confirm the
  other slice's deltas name neither requirement, and if one does, re-derive this slice's restatement from
  the post-archive text.
- **A grep-based verification producing false positives.** The check must exclude historical
  version-history prose and the `0046_01` narrative sentence; it asserts over live forward-looking prose.
- **Empty edge case:** a repo state in which one of the target lines has already been reworded by a
  sibling — the task's assertion is over the *end state* of the line, so an already-correct line passes.

## Impact

- **Affected spec capabilities:** `backlog` (`openspec/specs/backlog/spec.md`), `backlog-continue`
  (`openspec/specs/backlog-continue/spec.md`), `plugin-docs` (`openspec/specs/plugin-docs/spec.md`) — each
  changed through this change's spec deltas, synced by `/ptp:archive`, never hand-edited.
- **Affected files (edited by the implementing agent):** `README.md`, `commands/backlog-continue.md`,
  `skills/ptp-backlog/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`. The three main spec files above
  are **not** among them.
- **Backwards compatibility:** N/A — pre-production, and this slice changes no behavior, no schema, and no
  status value. An existing board needs no edit.
- **Telemetry:** none.
- **Migration:** none.
- **Docs:** this change *is* the docs change. No version bump is required by this slice on its own; the
  epic's release note is `0054_01`'s to carry.

## Success criteria

- Searching `README.md`, `commands/`, and `skills/` for the four phrasings that assert the review as
  outstanding work — ``review-full` then``, `run /ptp:review-full to convergence`,
  `review-full convergence gate`, and ``drives `/ptp:review-full``` — leaves only matches that are not
  about `in-review` at all. At planning time that search returns four lines: `README.md:245`,
  `commands/backlog-continue.md:2`, and `skills/ptp-backlog-continue/SKILL.md:3`, all three corrected by
  this change, plus `commands/full.md:18`, which is a `codex.mode` sentence naming `/ptp:review-full` in
  an unrelated context and is expected to remain. (A blanket `in-review` regex is deliberately not the
  criterion — it matches 124 lines, nearly all correct; see `design.md` §6.)
- This change's `backlog` spec delta carries a `MODIFIED` restatement of the entry-model requirement whose
  `in-review` prose asserts no missing performer, so no such clause survives the archive sync.
- This change's `backlog-continue` spec delta carries a `MODIFIED` restatement whose bare-flow step list
  and the capability's marker-skip requirement agree that the review step is a gate with two satisfiers.
- `README.md`'s board-setup material glosses `In Review`, and its `/ptp:backlog-continue` catalog row
  names the review as a gate rather than as outstanding work.
- Both `description` frontmatter strings name the gate rather than an unconditional `/ptp:review-full` run.
- The blocked-vs-in-review distinction appears as an **authored** statement in exactly one file
  (`skills/ptp-backlog/SKILL.md`); every other occurrence is in the owner's terms and names `ptp-backlog`
  as authoritative, and none introduces a variant framing or an obligation the skill does not state.
- `npx -y openspec validate 0054_05_clarify-in-review-semantics --strict` passes.
- The paths `git diff --name-only` reports **that were not already dirty** at `tasks.md` Task 0's recorded
  baseline are confined to the four files listed under *Impact* — no workflow, script, or agent file is
  touched. The criterion is baseline-relative rather than absolute because this branch may already carry
  unrelated working-tree changes from concurrently planned sibling slices; a path dirty before Task 1 ran
  is out of this slice's scope and is reported, not reverted. (`/openspec/` is gitignored in this
  repository, so neither the spec files nor the change folder appears in `git diff`; their absence is
  expected.)
- `openspec/specs/backlog/spec.md`, `openspec/specs/backlog-continue/spec.md`, and
  `openspec/specs/plugin-docs/spec.md` are byte-identical to their pre-change state when the tasks are
  complete — the corrections are `/ptp:archive`'s to apply.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0054_05_clarify-in-review-semantics\brainstorm.md`
- Design: `E:\git\AlmogMaayan\ptp\openspec\changes\0054_05_clarify-in-review-semantics\design.md`
- Owning contract for the corrected definition: `E:\git\AlmogMaayan\ptp\skills\ptp-backlog\SKILL.md`
- Marker-skip requirement this slice aligns prose with:
  `E:\git\AlmogMaayan\ptp\openspec\specs\backlog-continue\spec.md` (lines 50–69)

Part of splitting 'Fix: /ptp:backlog-continue re-runs code review that /ptp:full already completed' into slices 0054_01_verify-review-gate-and-reconcile-marker-specs, 0054_02_rename-review-markers-to-stages, 0054_03_scope-code-fingerprint-to-change-footprint, 0054_04_stages-record-apply-and-archive, 0054_05_clarify-in-review-semantics. This slice depends on 0054_01_verify-review-gate-and-reconcile-marker-specs and 0054_03_scope-code-fingerprint-to-change-footprint.
