# Tasks — 0059_03_review-tally-in-stage-markers

Paths are repo-relative. "The field contract" means `design.md`'s field shape, key-union rule, and
omit-never-fabricate rule. Depends on `0059_01_review-cycle-tally-capture` for the tally the loop
returns.

## 0. Precondition — the 0059_01 persistence conflict must be settled first

- [x] 0.1 Confirm sibling `0059_01_review-cycle-tally-capture` no longer normatively forbids what this
  slice does (see `design.md > Slice boundary`). **Settled during plan review (0059_01's own
  `review-plan-full` had already converged; this rescoping was applied afterward, in the epic's
  post-join cross-slice recheck):** 0059_01's requirement now reads "This change (`review-cycle-tally`)
  adds only accumulation and the terminal-outcome return; it SHALL add no on-disk side effect of its
  own and SHALL NOT itself modify the review-convergence marker schema. This is a **scope boundary,
  not a standing prohibition**: a separate capability (`stage-records`, via
  `review-tally-in-stage-markers`) MAY add `reviewTally` to the marker schema as its own additive
  field..." and its disk scenario is retitled "This change writes the tally to disk nowhere" with the
  same rescoping. Verify: `grep -c "never written to disk" openspec/changes/0059_01_review-cycle-tally-capture/specs/review-cycle-tally/spec.md`
  prints `0` — confirmed.

## 1. Define the field on the owning skill

- [x] 1.1 In `skills/ptp-review-loop/SKILL.md` `## Review-convergence marker`, add `reviewTally` to
  the JSON schema block, add one field-table row defining its keys, its cycle count and its seven
  non-negative-integer counters (`found`, `accepted`, `rejected`, `belowThreshold`, `droppedManual`,
  `fixed`, `capped` — `capped` a count, not a boolean), and its all-four-kinds scope, and add a paragraph stating it is purely additive — absent
  means unknown, no migration, no rewrite, no marker version bump — modelled on the existing
  `minSeverity` paragraph; verify: `grep -c reviewTally skills/ptp-review-loop/SKILL.md` prints at
  least `3`, and one match is inside the fenced schema block.
- [x] 1.2 In the same file, add `reviewTally` to the `deferMarker = true` returned-outcome tuple, to
  both standalone terminal-state marker-write instructions (`converged` and `cap-reached`), and state
  the omit-entirely-on-failure rule — including the omission note per `design.md > Where the omission
  is noted`: one line in the writer's own terminal report beside where it already reports a
  marker-write failure, reported-but-not-fatal, changing no terminal state — and that the field is
  non-deciding (no skip-predicate input, no fingerprint input); verify: the `deferMarker` paragraph,
  both terminal-state marker-write paragraphs, and one non-deciding sentence each contain
  `reviewTally`, and the omit rule contains the literal
  `Review tally omitted from the stage marker`.

## 2. Wire every combined writer

- [x] 2.1 In `commands/review-full.md`'s *Review-convergence marker (single combined write)*, add a
  `reviewTally` bullet: key union of the phases that ran, key set equals `reviewers`, omitted entirely
  if unproducible **with the omission noted in the combined summary per `ptp-review-loop`'s omission
  note (referenced, not restated)**, same single atomic write; verify: that section contains
  `reviewTally`, `key union`, and `omission`, and the *Preconditions*-STOP no-marker rule is
  unchanged.
- [x] 2.2 Add the same bullet to `commands/review-plan-full.md`'s combined `stages/plan.json` write
  section; verify: `grep -n reviewTally commands/review-plan-full.md` prints a line inside that
  section.
- [x] 2.3 Add the same bullet to `skills/ptp-review-brainstorm-full/SKILL.md`'s combined
  `stages/brainstorm.json` write section; verify: `grep -c reviewTally
  skills/ptp-review-brainstorm-full/SKILL.md` prints at least `1`.
- [x] 2.4 Add the same bullet to `skills/ptp-review-prd-full/SKILL.md`'s combined
  `stages/prd.json` write section, including the per-epic one-write rule; verify:
  `grep -c reviewTally skills/ptp-review-prd-full/SKILL.md` prints at least `1`.
- [x] 2.5 In `agents/ptp-review.md`'s combined `stages/code.json` write section, add `reviewTally`
  sourced from its two inlined phase loops, with the same omitted-and-noted rule as 2.1, leaving its
  two no-marker cases untouched; verify:
  `grep -n reviewTally agents/ptp-review.md` prints a line, `grep -c omission agents/ptp-review.md`
  is at least `1`, and
  `grep -c FIX_TARGET_ESCALATION agents/ptp-review.md` is unchanged from before the edit.
- [x] 2.6 In `commands/review-fix.md` step 7, add a `reviewTally` bullet stating **every** counter per
  `design.md`'s *Derivation in `/ptp:review-fix`* table — one key for the frozen review's single
  reviewer, `cycles: 1`, `found` = the frozen set's size, `droppedManual: 0`, `belowThreshold: 0`,
  `rejected` / `accepted` from confirmation, `fixed` from the post-fix verification, `capped: 0`;
  restate that a frozen `code` review still stamps no marker and so no tally; verify: step 7 contains
  each of the literals `reviewTally`, `cycles`, `found`, `droppedManual`, `belowThreshold`,
  `rejected`, `accepted`, `fixed`, `capped`, and the code-exemption sentence still names
  `stages/code.json`.

## 3. Verification

- [x] 3.1 Confirm no lifecycle writer gained the field; verify:
  `grep -l reviewTally agents/ptp-apply.md commands/archive.md commands/apply.md
  skills/ptp-archive-force/SKILL.md` prints nothing.
- [x] 3.2 Confirm a pre-existing marker without the field stays valid: if
  `openspec/changes/0059_03_review-tally-in-stage-markers/stages/plan.json` already exists (this
  change's own plan-review marker), move it aside first and restore it byte-for-byte at the end —
  never delete a real marker. Write a fixture at that path holding only `kind`, `terminalState`,
  `reviewers`, `iterations`, `timestamp`, run
  `npx -y openspec validate 0059_03_review-tally-in-stage-markers --strict`, then remove the fixture
  and restore any saved marker; verify: validate exits `0` with the fixture present, the restored
  file (when there was one) is byte-identical to what was saved, and
  `grep -rc reviewTally openspec/changes/archive/*/stages/` reports `0` for every file (nothing was
  rewritten).
- [x] 3.3 Run `npx -y openspec validate 0059_03_review-tally-in-stage-markers --strict`,
  `node scripts/check-prompt-budgets.js`, and `node scripts/ptp-skill-behavior-tests.js`; verify: all
  three exit `0` and no checker line names a file edited in tasks 1.1–2.6. **Resolved in the epic's
  post-join cross-slice recheck:** `skills/ptp-review-loop/SKILL.md` had grown to 10715 words across
  0059_01+0059_02+0059_03's cumulative edits; extracted the `## Review cycle tally` accumulation
  mechanics (0059_01's content) into a new `skills/ptp-review-loop/references/review-cycle-tally.md`,
  registered in the Section index, leaving a short pointer inline — the same established pattern
  0059_02 used for its own table-format content. File now measures within the 10000-word cap; the two
  remaining violations (`ptp-brainstorming`, `ptp-verification-before-completion`) are unrelated,
  pre-existing, from epic 0057.
