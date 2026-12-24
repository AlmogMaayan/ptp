`L` is `skills/ptp-review-loop`, and `TESTS` is `node scripts/ptp-skill-behavior-tests.js`.  Behavior and exact phrases are in `design.md`.

## 1. Failing tests

- [x] 1.1 In `L/behavior-tests.md`, add one `requires` assertion for each row of the design's *Fixed phrases* table, with `file` set for reference files; verify: `TESTS` names all eleven `size-repair-*` ids.
- [x] 1.2 In the same file, add a pressure test: the extra review, pass 4 of 3, leaves one small finding open, which tempts the reader to run pass 5 or report the cap; verify: `TESTS` reports no structure problem.

## 2. References

- [x] 2.1 Create `L/references/size-repair.md` with sections *Entry*, *The pass*, *End states* and *Report*; verify: `TESTS` no longer names the seven ids on that file. [test: 1.1, 1.2]
- [x] 2.2 In `L/references/bounded-review.md`, link condition 2 to the extra review, keep condition 1 a direct halt, let report item 2 name the extra review and its open items, and add the failed call to `openFindings`; verify: `TESTS` no longer names `size-repair-growth-route`. [test: 1.1]
- [x] 2.3 In `L/references/final-pass-fix-check.md`, make the check run on the extra review too, skip it on any pass with a size breach, and take the extra review's end state and `DONE` line from `size-repair.md`; verify: `TESTS` no longer names `size-repair-fix-check`. [test: 1.1]
- [x] 2.4 In `L/references/review-cycle-tally.md`, count a completed extra review as one cycle and a failed one as none; verify: `TESTS` no longer names `size-repair-cycle`. [test: 1.1]

## 3. Loop skill

- [x] 3.1 In `L/SKILL.md`, make the section index load `size-repair.md` and the fix check for the extra review, and at steps (a), (g2), (h) and (i) carve out the extra review with a short link to `size-repair.md`; verify: `TESTS` exits 0. [test: 1.1]
- [x] 3.2 In `L/SKILL.md`, adding at most 100 words with 3.1, correct the text the extra review makes false: both `DONE` paragraphs, both halt-state sections, and the cap and budget hard rules; verify: `grep -c "extra review" skills/ptp-review-loop/SKILL.md` prints 8 or more, and `node scripts/check-prompt-budgets.js` exits 0. [test: 1.1]

## 4. Release and verification

- [x] 4.1 In the README `review.maxIterations` row, note that a growth breach may add one extra review past the cap; verify: `grep "review.maxIterations. | integer" README.md` prints a line with `extra review`. [prose-exempt: docs]
- [x] 4.2 Bump the patch version from its current value in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a README changelog row tagged `(0114_01_02)` on top; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installers]
- [x] 4.3 Run `node scripts/ptp-test.js 0114_01_02_growth-breach-extra-review` and `npx -y openspec validate 0114_01_02_growth-breach-extra-review --strict`; verify: both exit 0.
