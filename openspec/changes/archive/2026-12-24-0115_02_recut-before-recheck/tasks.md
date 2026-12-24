`SKILL` is `skills/ptp-full/SKILL.md`.  `TESTS` is `scripts/ptp-apply-role-tests.js`.  `REF` is the recheck reference file that `0115_01_narrow-recheck-pass` creates.

## 1. Preconditions and tests first

- [x] 1.1 Confirm `0115_01_narrow-recheck-pass` is applied, find `REF`, and copy `SKILL` and `REF` to a temporary folder outside the repository; verify: `.claude-plugin/plugin.json` says 0.60.0, `skills/ptp-full/references/` holds exactly one file besides `opus-recut.md`, and both copies exist, else stop as blocked. [prose-exempt: apply agent]
- [x] 1.2 In `TESTS`, add `forbids` assertions on `SKILL` for `join → recheck → gate\s+cycle` and `re-apply this same gate`, and `requires` assertions for `recheck walk once over the final\s+slice set`, `split counts as a change` and `skips the recheck walk`; verify: `node scripts/ptp-apply-role-tests.js` fails and names all five.
- [x] 1.3 In `TESTS`, add two `requires` assertions on `REF`, for `final replacement` and `before its first review`, each matched only inside a `## Split dependencies` section; verify: `node scripts/ptp-apply-role-tests.js` fails and names both.
- [x] 1.4 In this change's spec delta, make the first two MODIFIED requirements equal to the text `0115_01_narrow-recheck-pass` ended with, except the one-walk sentence and the size-halt scenario; verify: a `diff` per requirement shows only those lines. [prose-exempt: openspec archive]

## 2. The new order

- [x] 2.1 In `SKILL`'s "If it splits" bullet, replace the sentence that re-applies the gate: after the children's reviews, the budget trigger goes on in the order *Both gate paths, one content* gives (`full-plan`, "Auto re-cut on plan-review budget exceeded"); verify: `node scripts/ptp-apply-role-tests.js` no longer reports the `re-apply this same gate` case.
- [x] 2.2 In `SKILL`'s "Both gate paths, one content" paragraph, replace the parallel-path order with the rounds, the single walk, the gate and the stop table of `design.md`, pointing to `REF` for split dependencies and keeping the serial-path text; verify: `node scripts/ptp-apply-role-tests.js` reports no 1.2 case.

## 3. Split dependencies

- [x] 3.1 In `REF`, add one `## Split dependencies` section with `design.md`'s rules on repointed dependencies, the two sides and unplanned replacements, and remove all of its rule for a repeated walk as *Invariants* says, changing nothing else; verify: `node scripts/ptp-apply-role-tests.js` exits 0, with both 1.3 cases passing.

## 4. Release

- [x] 4.1 Set the version to 0.61.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top `README.md` changelog row tagged `(0115_02)`; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 5. Verification

- [x] 5.1 Compare `SKILL` and `REF` with their 1.1 copies; verify: `SKILL` differs only in the 2.1 sentence and the 2.2 paragraph, `REF` only gains its section and loses its repeated-walk rule, and `node scripts/check-prompt-budgets.js` exits 0.
- [x] 5.2 Run the release checks; verify: `node scripts/ptp-test.js 0115_02_recut-before-recheck` and `npx -y openspec validate 0115_02_recut-before-recheck --strict` both exit 0.
