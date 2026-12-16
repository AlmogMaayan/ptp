# Tasks — 0059_06_multi-change-orchestrator-tally-rollup

## 1. `skills/ptp-full/SKILL.md`

- [x] 1.1 In the *Terminal report* section, add the per-slice tally table to both the
      plan-convergence STOP bullet and the plan-phase summary of the ran-to-completion bullet,
      byte-stable with respect to member completion order, with no table for a slice the report does
      not reach; verify: `grep -n "tally" skills/ptp-full/SKILL.md` shows both bullets covered.
- [x] 1.2 State in Phase A step 3 that a slice given a post-join cross-slice recheck renders the
      key-wise sum of its passes and names the pass count, and that no gate reads a tally; verify:
      `grep -n "key-wise" skills/ptp-full/SKILL.md` matches, and the apply-phase half still defers to
      `ptp-full-apply` (`grep -c "three-bucket" skills/ptp-full/SKILL.md` still returns `1`).

## 2. `workflows/ptp-full-apply.js`

- [x] 2.1 Add an optional `reviewTally: { type: 'object' }` property to `REVIEW_SCHEMA`, leaving
      `required` as `['terminalState']` and every gate untouched; verify:
      `node --check workflows/ptp-full-apply.js` exits 0 and
      `grep -n "reviewTally" workflows/ptp-full-apply.js` shows the property outside `required`.
- [x] 2.2 Add a `readReviewTally(review)` helper mirroring `readReviewFixCounts`, returning the
      returned object or the string `'unknown'`, and set the story record's `reviewTally` from the
      **final** review result in the same object literal that already sets `fixCounts`, and leave the
      apply-failure record (which sets no `fixCounts`) with **no** `reviewTally` field, leaving
      `reviewEscalatedFrom`, `timings`, prompts, and `args` unchanged; verify:
      `node --check workflows/ptp-full-apply.js` exits 0,
      `grep -c "readReviewTally(finalReview)" workflows/ptp-full-apply.js` returns `1`, and
      `grep -n "haltedRecord = {" workflows/ptp-full-apply.js` shows a literal with no `reviewTally`.

## 3. `skills/ptp-full-apply/SKILL.md`

- [x] 3.1 In *Terminal report* item 2, require one tally table per `processed` /
      `applied (review pending)` story under its outcome row, leaving the three buckets, columns,
      resume command and archive recommendation unchanged; verify: `grep -n "tally"
      skills/ptp-full-apply/SKILL.md` shows the addition inside *Terminal report*.
- [x] 3.2 Write the three-step resolution order — story-record `reviewTally`, then this skill's own
      `Bash` read of `openspec/changes/<id>/stages/code.json` when the record says `unknown` and
      `applyOk` is true (rendered marker-sourced), then `unknown` — plus the never-started no-read
      rule, the escalated surface-don't-sum rule, and the never-crash rule; verify:
      `grep -c "stages/code.json" skills/ptp-full-apply/SKILL.md` returns at least `2` (the
      pre-existing marker paragraph plus the new resolution-order text).

## 4. Verification

- [x] 4.1 Confirm no surface restates `0059_02`'s table format and every new rule cites its owning
      slice by id; verify: `grep -rn "0059_02\|0059_03" skills/ptp-full skills/ptp-full-apply`
      matches in each edited skill file.
- [x] 4.2 Confirm `commands/plan-multiple.md` was left untouched, since `/ptp:plan-multiple` wraps no
      review orchestrator and `0059_05_single-change-process-tally-reports` requires such a process to
      print no tally and no `unknown` placeholder; verify: `grep -ci "tally"
      commands/plan-multiple.md` returns `0`.
- [x] 4.3 Run `npx -y openspec validate 0059_06_multi-change-orchestrator-tally-rollup --strict`,
      `node --check workflows/ptp-full-apply.js`, `node scripts/check-prompt-budgets.js`, and
      `node scripts/ptp-skill-behavior-tests.js`; verify: validate and `--check` exit 0, the budget
      checker reports only the two pre-existing violations
      (`ptp-brainstorming` description-form, `ptp-verification-before-completion`
      description-present), and the behavior tests report OK.
