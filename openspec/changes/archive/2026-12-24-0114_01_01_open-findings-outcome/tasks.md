`S` is `skills/ptp-review-loop/SKILL.md`, `B` is `references/bounded-review.md`, `C` is `references/review-cycle-tally.md` and `T` is `behavior-tests.md`, all beside `S`.  `TESTS` is `node scripts/ptp-skill-behavior-tests.js`.

## 1. Failing tests

- [x] 1.1 In `T`, add the nine assertions of `design.md` § *Fixed phrases* (eight `requires`, one `forbids`), with `file` set for `B` and `C`; verify: `TESTS` exits 1 and names all nine ids.
- [x] 1.2 In `T`, add a pressure test: a size halt after a pass that fixed two findings tempts to return an empty `openFindings` or count both as `capped`; required behavior: both listed as `(fixed, not checked)`, `fixed` 2, `capped` 0; verify: `TESTS` reports no missing-label error for it.

## 2. The outcome field

- [x] 2.1 In `B`, add an `openFindings` section with the design's item shape, table and rules, for `artifact` and `brainstorm`, in both `deferMarker` modes; verify: `TESTS` no longer names the four ids on `B`. [test: 1.1]
- [x] 2.2 In `B`'s `ARTIFACT BUDGET EXCEEDED` section, make report item 4's open findings print `openFindings`, finalize `fixed` and `capped` before the tally table, and return `reviewTally` and `openFindings` in both modes; verify: `awk '/^## .ARTIFACT/{p=1;next} /^## /{p=0} p'` on `B`, piped to `grep -c openFindings`, prints 2 or more. [test: 1.2]
- [x] 2.3 In `S`, add `openFindings` (`artifact` and `brainstorm` only) to the `deferMarker` return list and the `DONE` and `ITERATION CAP REACHED` returns, and returning it to `B`'s section-index line; verify: `grep -c openFindings` on `S` prints 4 or more, and `TESTS` no longer names `open-findings-returned`. [test: 1.1]

## 3. The tally

- [x] 3.1 In `C`, define `capped` by the `review-cycle-tally` delta in the dispositions table and the terminal-counter paragraph, and return the tally at every terminal state; verify: `TESTS` no longer names the two ids on `C`. [test: 1.1]
- [x] 3.2 In `S` § *Review cycle tally*, return `reviewTally` at every terminal state and finalize only `fixed` from `fixed_candidates`; in § *Review-convergence marker* change "each of its two terminal states" to "each terminal state"; verify: `grep -c 'state from the retained .fixed_candidates'` on `S` prints 0, and `TESTS` no longer names `tally-no-two-state-return`. [test: 1.1]
- [x] 3.3 In `S` step (h), move the tally-accumulation paragraph above the size check, so a halting pass is tallied first; verify: `TESTS` exits 0. [test: 1.1]
- [x] 3.4 Keep the net growth of `S` under 60 words, by removing repeated text beside the edits; verify: `wc -w` on `S` prints less than 9815, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: size limit]

## 4. Release and verification

- [x] 4.1 Bump the patch version from its current value in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a README changelog row tagged `(0114_01_01)` on top; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installers]
- [x] 4.2 Run `node scripts/ptp-test.js 0114_01_01_open-findings-outcome` and `npx -y openspec validate 0114_01_01_open-findings-outcome --strict`; verify: both exit 0.
