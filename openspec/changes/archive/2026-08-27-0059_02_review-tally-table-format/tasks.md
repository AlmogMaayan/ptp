# Tasks — 0059_02_review-tally-table-format

Paths are repo-relative. "The reference" means `skills/ptp-review-loop/references/review-tally-table.md`.
Depends on `0059_01_review-cycle-tally-capture` having landed the `reviewTally` shape.

## 1. Own the format in one file

- [x] 1.1 Create the reference stating the caption (change id plus the producing run's terminal-state
  literal, reproduced verbatim, no vocabulary of its own) and the eight columns `Reviewer`, `Cycles`,
  `Found`, `Accepted`, `Rejected`, `Below threshold`, `Fixed`, `Capped` with `Reviewer` left-aligned and
  the seven counts right-aligned; verify: the file exists and
  `grep -c "Below threshold" skills/ptp-review-loop/references/review-tally-table.md` prints at least 1.
- [x] 1.2 In the reference, map the seven count columns one-to-one onto `reviewTally`'s `cycles`,
  `found`, `accepted`, `rejected`, `belowThreshold`, `fixed`, `capped`, and state that `droppedManual`
  gets no column — so `Found` may exceed `Accepted` plus `Rejected` plus `Below threshold` without a
  finding having been lost, and the `review-cycle-tally` reconciliation identity is checked against the
  tally object rather than the visible columns; verify:
  `grep -c "belowThreshold" skills/ptp-review-loop/references/review-tally-table.md` prints at least 1
  and the file names all seven count keys plus `droppedManual`.
- [x] 1.3 In the reference, define the row set as the run's **configured** reviewer set and the skip row
  for a configured reviewer that never ran — reviewer name plus the run's stated reason, an em dash in
  all seven count cells, never omitted; verify: the file contains `configured`, `skipped`, and the
  statement that the row is never omitted.
- [x] 1.4 In the reference, define the per-cell `unknown` rule (never `0`, never blank) and the totals
  row: numeric cells only, no coercion of `—` or `unknown`, label `Total (partial)` when any row is a
  skip row **or carries an `unknown` count cell**, always rendered even for one reviewer; verify: the
  file contains `unknown` and `Total (partial)`, and the sentence stating the `Total (partial)` trigger
  names both a skip row and an `unknown` cell.
- [x] 1.5 In the reference, define the empty case — an empty configured reviewer set renders the caption
  then the literal `None`, with no header, rows, or totals row; verify: the file contains `None` and the
  no-table statement.
- [x] 1.6 Register the reference in the `## Section index` of `skills/ptp-review-loop/SKILL.md` and give
  it no heading matching a `check-prompt-budgets.js` policy name (`Terminal states` included); verify:
  `node scripts/check-prompt-budgets.js` reports no violation naming `ptp-review-loop` or
  `review-tally-table.md` (the repo carries two pre-existing, unrelated violations —
  `skills/ptp-brainstorming/SKILL.md` and `skills/ptp-verification-before-completion/SKILL.md`, both
  from already-merged epic 0057 and out of this change's scope; fixing them is not this task's job) and
  `grep -c "references/review-tally-table.md" skills/ptp-review-loop/SKILL.md` prints at least 1.

## 2. Land the five standalone -loop commands as first consumers

- [x] 2.1 In `skills/ptp-review-loop/SKILL.md`, make the tally table the **first** numbered item of the
  `### DONE` report list, citing the reference by path rather than restating the format, and renumber
  the existing items; verify: the first list item under `### DONE` names
  `references/review-tally-table.md` and the list's items are numbered `1.`–`6.` consecutively.
- [x] 2.2 Do the same for the `### ITERATION CAP REACHED` report list, ahead of its open-findings item;
  verify: the first list item under that heading names `references/review-tally-table.md` and the
  open-findings item follows it.
- [x] 2.3 In both report sections, scope the print to `deferMarker = false` and require a
  `deferMarker = true` run to return its tally to the orchestrator instead of printing; verify:
  `grep -c "deferMarker" skills/ptp-review-loop/SKILL.md` increases and both terminal sections name it
  in the tally item.
- [x] 2.4 Leave `commands/review-loop.md`, `commands/review-plan-loop.md`,
  `commands/codex-review-loop.md`, `commands/codex-review-plan-loop.md`, and
  `commands/codex-review-prd-loop.md` unedited; verify: `git diff --name-only -- commands/` prints
  nothing.

## 3. Verification

- [x] 3.1 Verify the whole change: `npx -y openspec validate 0059_02_review-tally-table-format --strict`
  passes, `node scripts/check-prompt-budgets.js` reports no violation naming `ptp-review-loop` or
  `review-tally-table.md` (same baseline carve-out as task 1.6 — the two pre-existing violations on
  unrelated epic-0057 skills are not this change's to fix), `node scripts/ptp-skill-behavior-tests.js`
  exits 0, and `node scripts/ptp-compact-lint.js --change 0059_02_review-tally-table-format` exits 0
  (that linter reads this change's own artifact folder only, never repo source files).
