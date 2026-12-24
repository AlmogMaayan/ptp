`SKILL` is `skills/ptp-full/SKILL.md`.  `REF` is `skills/ptp-full/references/narrow-recheck.md`.  `TESTS` is `scripts/ptp-apply-role-tests.js`.

`design.md` holds the rules that `REF` spells out.

## 1. Tests first

- [x] 1.1 In `TESTS`, add six assertions on `SKILL`: `requires` `references/narrow-recheck\.md`, `no recheck failed` and `findings of its full review`; `forbids` `step 2e`, `further .review-plan-full. pass` and `recheck's, if one ran`; verify: `node scripts/ptp-apply-role-tests.js` fails and names all six.
- [x] 1.2 In `TESTS`, add six `requires` assertions on `REF`: `OS temp folder`, `either signal is missing`, `no second reviewer`, `never asks for a re-cut`, `review\.minSeverity` and `cap-reached`; verify: `node scripts/ptp-apply-role-tests.js` fails and reports `REF` as unreadable.

## 2. The new reference file

- [x] 2.1 Create `REF`, opening with a `> Loaded from skills/ptp-full/SKILL.md when:` line, with the copy, the comparison, the rule for a changed dependency, and the walk, repeated walks included; verify: the `OS temp folder` and `either signal is missing` cases of `TESTS` pass.
- [x] 2.2 In `REF`, add the pass: its target, question, mismatch definition, limits, return table and pass condition; verify: the `no second reviewer`, `never asks for a re-cut` and `review\.minSeverity` cases of `TESTS` pass.
- [x] 2.3 In `REF`, add the marker write, the tally counts, the report lines, the next step and the `/ptp:full-apply` advice; verify: the `cap-reached` case passes and no failure of `TESTS` names `REF`.

## 3. The orchestrator

- [x] 3.1 In `SKILL`, make step 2's *Parallel* bullet copy plan files per `REF` before each first review, re-cut children included, and cut step 3's *Parallel path* bullet to: `REF`'s recheck runs between the join and the gate; verify: `grep -c "narrow-recheck.md"` on `SKILL` prints at least 2, and the `step 2e` and `further .review-plan-full. pass` cases pass.
- [x] 3.2 In `SKILL`, make step 3's opening gate rule, its "Under fan-out" paragraph and Phase B's entry condition need every full review green and `no recheck failed`, with a passed recheck clearing nothing; verify: that case of `TESTS` passes and `grep -c "no recheck failed"` on `SKILL` prints at least 3.
- [x] 3.3 In `SKILL` *Hard rules*, give "The plan-convergence gate blocks the apply phase" the same condition, and cut "Phase A's paths differ only in join point" to: the recheck runs between the join and the gate; verify: `sed -n '/^## Hard rules/,$p'` on `SKILL` finds `no recheck failed` and no `every slice green`. [prose-exempt: ptp-full outer session]
- [x] 3.4 In `SKILL`, let a budget halt add the open `findings of its full review`, and cut "A rechecked slice's tally" to the sum, the pass count, the `unknown` rule, the full review's state as caption, and that no gate reads it; verify: the `findings of its full review` and `recheck's, if one ran` cases pass.
- [x] 3.5 In `SKILL` *Terminal report*, let a failed recheck alone cause the *Plan-convergence STOP*, make it and *Ran to completion* show each recheck result beside the full review's state, with the STOP's next step and advice per `REF`; verify: `sed -n '/^## Terminal report/,/^## Hard rules/p'` on `SKILL` finds `narrow-recheck.md` in both bullets. [prose-exempt: ptp-full outer session]

## 4. Release

- [x] 4.1 Set version 0.60.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top `README.md` changelog row tagged `0115_01`; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 5. Verification

- [x] 5.1 Verify: `node scripts/ptp-test.js 0115_01_narrow-recheck-pass` exits 0, `npx -y openspec validate 0115_01_narrow-recheck-pass --strict` passes, `wc -w` on `SKILL` prints at most 9331, and `git diff HEAD` on `SKILL` changes no line of the "Both gate paths, one content" paragraph.
