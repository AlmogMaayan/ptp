`S` is `skills/ptp-review-loop/SKILL.md`, `Z` is `references/size-repair.md` and `T` is `behavior-tests.md`, both beside it.  `design.md` holds the rules.

## 1. Failing tests

- [x] 1.1 In `T`, add `requires` assertions on `Z` for both halt-at-once rows, the undo row, "passes the budget and record checks", pre-trim growth comparison, and the lost-fact instruction.  Remove `size-repair-entry`, and make `size-repair-growth-route` expect the size repair; verify: `node scripts/ptp-skill-behavior-tests.js` prints `FAIL ptp-review-loop`.
- [x] 1.2 In `T`, also assert `trimmedDocuments` on `S` as input and as outcome field, and on `Z` `Converged on the extra review after a size trim`; verify: the same command names each new assertion id.
- [x] 1.3 In `T`, add a pressure test where the trimmed text stays over budget and a second trim is tempting, requiring undo and halt; verify: the same command prints no missing-label error.

## 2. The size repair

- [x] 2.1 In `Z`, write every rule of `design.md`, replacing its growth-only *Entry* and any text that halts a first breach at once; verify: the assertions on `Z` pass. [test: 1.1, 1.2]
- [x] 2.2 In `references/bounded-review.md`, send a step (h) breach to `Z` before the halt, apply the "Fixing" rules to the trim, and add the report's trim lines; verify: the `size-repair-growth-route` assertion passes. [test: 1.1]
- [x] 2.3 In `references/final-pass-fix-check.md`, say that the trim record uses the fix diff's form; verify: `grep -c "trim record"` on it prints 1 or more. [test: 1.1]

## 3. Links in the loop contract

- [x] 3.1 In `S`, add short links to `Z` at the inputs table, state table, returned outcome, `DONE` line, step (b)'s fresh-process rule, step (g2)'s and the `dispatched` row's separate calls, and step (h), and replace text that halts a first breach at once; verify: `node scripts/ptp-skill-behavior-tests.js` and `node scripts/check-prompt-budgets.js` exit 0. [test: 1.2, 1.3]

## 4. Release and verification

- [x] 4.1 Compare the `#### Scenario:` names of this change's `MODIFIED` requirements with the current specs and the `0114_01_02_growth-breach-extra-review` delta; verify: a script lists no missing name, and `npx -y openspec validate 0114_01_03_size-breach-trim --strict` exits 0.
- [x] 4.2 Bump the minor version from its current value in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, add a README changelog row tagged `(0114_01_03)` on top, and make the README `review.maxIterations` row say any size breach may add the extra review; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installers]
- [x] 4.3 Run `node scripts/ptp-test.js 0114_01_03_size-breach-trim`; verify: it exits 0.
