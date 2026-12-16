## 1. Size operation

- [x] 1.1 `scripts/ptp-learn.js`: add `--size` per design.md, counting with 0101_02's `LESSON_HEADING_RE`; drop `--size` from `usage-reserved-operation`; extend `--self-test` with cases `size-off-silent`, `size-two-files`, `size-missing-no-file`, `size-same-file`, `size-unreadable`, `size-crlf-lines`, `size-roundtrip-heading-like`, `size-read-only` and `size-with-append`; verify: `node scripts/ptp-learn.js --self-test` passes those nine cases and `usage-reserved-operation` for `--list-insights`, and `grep -c "LESSON_HEADING_RE =" scripts/ptp-learn.js` prints 1.
- [x] 1.2 `skills/ptp-learn/SKILL.md`: add a `## Size line` section that states design.md § Placement rule and the exact `--size` call; verify: `grep -c "^## Size line" skills/ptp-learn/SKILL.md` prints 1. [prose-exempt: outer session of every invoked command]

## 2. Marker check

- [x] 2.1 Create `scripts/check-learnings-size-line.js` per design.md § Marker check, holding `SIZE_LINE_SENTENCE`, with fixtures `clean-tree`, `missing-sentence`, `duplicate-sentence`, `outside-report`, `no-commands` and `missing-owner-section`; verify: `node scripts/check-learnings-size-line.js --self-test` passes those six, and the real scan exits 1 with one `missing-sentence` finding per command file.
- [x] 2.2 `scripts/ptp-test.js`: add steps `learnings-size-line` (the scan) and `learnings-size-line-self-test` before `compact-lint`, keeping any step 0101_01 added; update the header comment, `printUsage` and `printList`; verify: `node scripts/ptp-test.js --list` prints both names before `compact-lint`, and `node scripts/ptp-test.js` prints `PASS learnings-size-line-self-test` and a `learnings-size-line` line (FAIL until 3.3) before `compact-lint`.

## 3. Command sweep

- [x] 3.1 Save `node scripts/check-prompt-budgets.js` output and a copy of `commands/` to a scratch folder outside the repo; verify: the saved copy holds as many `.md` files as `ls commands/*.md` (52 today), and the saved output file is non-empty.
- [x] 3.2 With a one-off Node script outside the repo, append the sentence to the `## Report` section of the 34 files that have one, per design.md § Sweep anchors; verify: the marker scan reports no finding for any of those 34 files. [prose-exempt: outer session of ordinary commands]
- [x] 3.3 With the same script, insert the sentence into the 18 owner commands at the design.md anchors, refusing a missing or repeated anchor; verify: `node scripts/check-learnings-size-line.js` exits 0, and `git diff --no-index --numstat <saved copy> commands` lists every command file, each with 0 deleted lines. [prose-exempt: outer session of owner commands]

## 4. Release

- [x] 4.1 `README.md`: add the size-line paragraph, with the design.md example line, to `## Commands` before `### Autonomous`; verify: `grep -cF "340 lines" README.md` prints at least 1. [prose-exempt: README readers]
- [x] 4.2 Move `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to the next minor version after the current one, and add its `README.md` changelog row above the top row, tagged `0101_03`; verify: `node -e` asserts both manifests hold the same new version, and the top changelog row names it. [prose-exempt: plugin installer and changelog readers]

## 5. Verification

- [x] 5.1 Verify `openspec/changes/0101_03_learnings-size-line/`, `scripts/` and `commands/`: `npx -y openspec validate 0101_03_learnings-size-line --strict` passes; every `node scripts/ptp-test.js 0101_03_learnings-size-line` step passes except, at most, `prompt-budgets`, whose `file: rule` pairs equal the output saved in 3.1; `node scripts/check-learnings-size-line.js` exits 0.
