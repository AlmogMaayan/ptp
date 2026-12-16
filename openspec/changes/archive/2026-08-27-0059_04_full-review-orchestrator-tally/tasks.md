# Tasks — 0059_04_full-review-orchestrator-tally

Paths are repo-relative. "The rule" below means the subsection added in task 1.1.

## 1. State the aggregation rule once

- [x] 1.1 In `skills/ptp-review-loop/SKILL.md`, add a `### Combined review tally` subsection inside
  `## Review-convergence marker`, beside the `deferMarker` contract: a phase that ran contributes its
  `reviewTally` verbatim keyed by reviewer, `capped` is never re-derived, a phase that did not run
  renders as the skip row, an unreadable tally renders `unknown`; verify:
  `grep -n "Combined review tally" skills/ptp-review-loop/SKILL.md` prints one line whose number is
  above the `## Per-iteration steps` line, and that subsection contains `verbatim`, `capped`,
  `skip row`, and `unknown`.

## 2. `/ptp:review-full`

- [x] 2.1 In `commands/review-full.md`, add the rendered aggregate as a numbered item of
  `### Combined summary` between the Phase 2 item and the overall-verdict item, citing the rule and
  the shared tally format by reference; and add to the Phase-1 `**Gate:**` paragraph that the STOP
  prints the same table; verify: `grep -c "review tally" commands/review-full.md` prints at least
  `2`, and the `**Gate:**` paragraph names the table.
- [x] 2.2 In `commands/review-full.md`'s `### Review-convergence marker` section, add `reviewTally` =
  the aggregate to the single combined `stages/code.json` write, stating no second write and that a
  phase whose tally is unreadable follows the `stage-records` unproducible-tally rule on the write
  side (the `unknown` rendering is print-side only); verify:
  `grep -n "reviewTally" commands/review-full.md` prints a line below the
  `### Review-convergence marker` heading line, and that section names the unproducible-tally rule.

## 3. `/ptp:review-plan-full`

- [x] 3.1 Apply task 2.1's edits to `commands/review-plan-full.md` (`### Combined summary` item plus
  the Phase-1 `**Gate:**` STOP line); verify: `grep -c "review tally" commands/review-plan-full.md`
  prints at least `2`, and the `**Gate:**` paragraph names the table.
- [x] 3.2 Apply task 2.2's edit to `commands/review-plan-full.md`'s
  `### Review-convergence marker` section for the `stages/plan.json` write; verify:
  `grep -n "reviewTally" commands/review-plan-full.md` prints a line below that heading line.

## 4. The two `-full` methodology skills

- [x] 4.1 In `skills/ptp-review-brainstorm-full/SKILL.md`, add the rendered aggregate as a report-shape
  item between the Phase 2 item and the combined-terminal-state item, citing the rule and the shared
  format, and state that all four rows of the combined-terminal-state table print it; verify: the
  `**Report shape:**` list names the tally and `grep -c "review tally"` prints at least `1`.
- [x] 4.2 In `skills/ptp-review-brainstorm-full/SKILL.md`'s
  `## Review-convergence marker (single combined write)` section, add `reviewTally` = the aggregate to
  the combined `stages/brainstorm.json` write; verify: `grep -n "reviewTally"` on that file prints a
  line below that heading line.
- [x] 4.3 Apply task 4.1's edits to `skills/ptp-review-prd-full/SKILL.md`; verify: its
  `**Report shape:**` list names the tally and `grep -c "review tally"` prints at least `1`.
- [x] 4.4 Apply task 4.2's edit to `skills/ptp-review-prd-full/SKILL.md` for the per-epic
  `openspec/changes/<id>/stages/prd.json` write; verify: `grep -n "reviewTally"` on that file prints a
  line below that heading line.

## 5. The inlining review agent

- [x] 5.1 In `agents/ptp-review.md`, make the agent aggregate its two inlined phases by the rule,
  carry `reviewTally` into its one `stages/code.json` write, and add `reviewTally` as an additive
  field of the `## Return` JSON, rendering no table; verify: `grep -c "reviewTally"
  agents/ptp-review.md` prints at least `2`, and the `## Return` section names it as additive.
- [x] 5.2 In `agents/ptp-review.md`, state that the two no-marker cases
  (`FIX_TARGET_ESCALATION`, `codex.mode = required` with no `codex` on PATH) also carry no tally;
  verify: the paragraph naming `FIX_TARGET_ESCALATION` also names the tally.

## 6. Verification

- [x] 6.1 Run `npx -y openspec validate 0059_04_full-review-orchestrator-tally --strict`,
  `node scripts/check-prompt-budgets.js`, and `node scripts/ptp-skill-behavior-tests.js`; verify:
  validate passes, the behavior tests exit `0`, and no budget violation line names any file edited by
  tasks 1.1–5.2.
