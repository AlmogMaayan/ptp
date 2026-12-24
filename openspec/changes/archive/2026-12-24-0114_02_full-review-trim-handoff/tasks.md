`P` is `commands/review-plan-full.md`, `R` is `skills/ptp-review-brainstorm-full/SKILL.md`, and `B` is `skills/ptp-brainstorm-full/SKILL.md`.  Exact texts are in `design.md`.

## 1. Failing tests

- [x] 1.1 In `scripts/ptp-apply-role-tests.js`, add `requires` assertions on `P` for the already-trimmed input in Phase 2, the second-reviewer line, and open findings beside `PHASE 2 ARTIFACT BUDGET EXCEEDED`; verify: `node scripts/ptp-apply-role-tests.js` prints a FAIL line for each on `P`.
- [x] 1.2 In the `behavior-tests.md` beside `R`, add the same three `requires` assertions, plus a pressure test where Phase 2 is tempted to trim a document Phase 1 trimmed; verify: `node scripts/ptp-skill-behavior-tests.js` prints `FAIL ptp-review-brainstorm-full`.
- [x] 1.3 In the `behavior-tests.md` beside `B`, add `requires` assertions for both size-halt table rows, each with `/ptp:plan-multiple <change-id>`, and for the relayed open findings, `unknown` when not returned; verify: `node scripts/ptp-skill-behavior-tests.js` prints `FAIL ptp-brainstorm-full`.

## 2. Both full reviews

- [x] 2.1 In `P` and `R`, pass Phase 1's `trimmedDocuments` as the already-trimmed input of the Phase 2 loop, name that one exception in the fresh-state text (in `R` also the hard rule), and add `trimmedDocuments` and `openFindings` to the marker section's phase-return list; verify: `grep -c trimmedDocuments` prints 2 or more for each file. [test: 1.1, 1.2]
- [x] 2.2 In `P` and `R`, make the Phase 1 gate, the report and the returned outcome carry the design's size-halt items for both halts; verify: `node scripts/ptp-apply-role-tests.js` exits 0. [test: 1.1, 1.2]
- [x] 2.3 In `R`, add `ARTIFACT BUDGET EXCEEDED` to the loop end states named in both phase sections, and change the tally text to all six rows; verify: `grep -c "All four" skills/ptp-review-brainstorm-full/SKILL.md` prints 0, and `node scripts/ptp-skill-behavior-tests.js` prints no `FAIL ptp-review-brainstorm-full`. [test: 1.2]

## 3. Brainstorm-full

- [x] 3.1 In `B`, add the two size-halt rows, a report item relaying the open findings (`unknown` when not returned) and second-reviewer line, both halts in the tally item, and the new row count; verify: `node scripts/ptp-skill-behavior-tests.js` exits 0. [test: 1.3]
- [x] 3.2 In `skills/ptp-full/SKILL.md`, delete only the parenthetical saying brainstorm-full's own table omits the size halts; verify: `grep -c "own table omits them" skills/ptp-full/SKILL.md` prints 0. [prose-exempt: remark only]

## 4. Release and verification

- [x] 4.1 Bump the patch version from its current value in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a README changelog row tagged `(0114_02)` on top; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installers]
- [x] 4.2 Run `node scripts/ptp-test.js 0114_02_full-review-trim-handoff` and `npx -y openspec validate 0114_02_full-review-trim-handoff --strict`; verify: both exit 0.
