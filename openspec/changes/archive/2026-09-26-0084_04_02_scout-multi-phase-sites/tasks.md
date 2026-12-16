Every literal, anchor, fixture pattern and the release rule are in `design.md`. Tasks assume 0084_03 and 0084_04_01 are applied.

- "Harness" means `node scripts/ptp-skill-behavior-tests.js`.
- "Budgets" means `node scripts/check-prompt-budgets.js`. It already fails on 8 backlog-command violations, so its gate is that no violation line names a file this slice touches.
- "Subsequence check" is the `design.md` snapshot rule. Take the snapshot before the file's first edit.

## 1. brainstorm-full (test first)

- [x] 1.1 Create `skills/ptp-brainstorm-full/behavior-tests.md` per `design.md` § Interfaces, or merge into its JSON fence if it exists. verify: the Harness prints `FAIL ptp-brainstorm-full` lines for the pre-step assertions (RED) and no `fixture` or `structure` line.
- [x] 1.2 Add the `scout` Inputs row and the `## Scout pre-step (gated)` section to `skills/ptp-brainstorm-full/SKILL.md`. [prose-exempt: agents running ptp-brainstorm-full] verify:
  - the Harness prints `PASS ptp-brainstorm-full`;
  - the subsequence check passes for the file;
  - Budgets prints no `ptp-brainstorm-full` line.
- [x] 1.3 Add the `scout:` line to `commands/brainstorm-full.md`. [prose-exempt: agents running /ptp:brainstorm-full] verify:
  - `grep -c 'scout:on|off' commands/brainstorm-full.md` prints 1;
  - the subsequence check passes;
  - Budgets prints no `commands/brainstorm-full.md` line.

## 2. Reviewer payload (test first)

- [x] 2.1 Extend `skills/ptp-review-loop/behavior-tests.md` with the `design.md` assertions and pressure section. verify: the Harness prints `FAIL ptp-review-loop` for the three new-sentence assertions (RED), and the required-set assertion passes.
- [x] 2.2 Add the *Scout map (kind `brainstorm`)* sub-bullet after the `brainstorm` first-iteration payload in `skills/ptp-review-loop/SKILL.md`. [prose-exempt: agents running ptp-review-loop] verify:
  - the Harness prints `PASS ptp-review-loop`;
  - the subsequence check passes;
  - Budgets prints no `ptp-review-loop` line.

## 3. Decompose sites

- [x] 3.1 Add the Inputs and Beat 2 paragraphs to `commands/plan-multiple.md` with its `:42` edits. [prose-exempt: agents running /ptp:plan-multiple] verify:
  - `grep -c 'scout:on|off'` prints at least 1;
  - `grep -c 'Beat-3 members carry no part (i)'` prints 1;
  - `grep -cF 'parse is **skipped'` prints 1;
  - the subsequence check passes;
  - Budgets prints no `plan-multiple` line.
- [x] 3.2 Add the two lines to `commands/brainstorm-decompose.md` with its `:52` edit. [prose-exempt: agents running /ptp:brainstorm-decompose] verify:
  - `grep -c 'Scout map'` prints 1;
  - `grep -c 'scout:on|off'` prints 1;
  - ``grep -cF 'and `scout:` tokens'`` prints 1;
  - the subsequence check passes;
  - Budgets prints no `brainstorm-decompose` line.
- [x] 3.3 If the gate section of `skills/ptp-run-at-model/references/scout-prestep.md` enumerates the commands that parse the token, add the three commands. [prose-exempt: agents running ptp-run-at-model] verify:
  - a `node -e` check prints `ok` when the file either has no such list or names all of `brainstorm-full`, `plan-multiple` and `brainstorm-decompose`;
  - the Harness prints `PASS ptp-run-at-model`.

## 4. Release

- [x] 4.1 Apply `design.md` § Release to both manifests and the `README.md` changelog, naming the single brainstorm-full scout, the payload forwarding, the beat-2 sites and the fixtures. [prose-exempt: plugin loader and README readers] verify:
  - `grep -h '"version"' .claude-plugin/*.json` shows one identical version, newer than 0.19.0;
  - `grep -c '0084_04_02' README.md` prints at least 1.
- [x] 4.2 Add `/ptp:brainstorm-full`, `/ptp:plan-multiple` and `/ptp:brainstorm-decompose` to the `README.md` `scout:on` / `scout:off` switch row (0084_04_01). [prose-exempt: README readers] verify: a `node -e` check prints `ok` when that one row names all six parsing commands.

## 5. Verification

- [x] 5.1 Final gate. verify:
  - `node scripts/ptp-test.js 0084_04_02_scout-multi-phase-sites` shows `FAIL` only for `prompt-budgets`, and only on the pre-existing lines;
  - `node scripts/ptp-single-pass-role-tests.js` exits 0;
  - `npx -y openspec validate 0084_04_02_scout-multi-phase-sites --strict` passes;
  - `grep -c 'scout' skills/ptp-review-brainstorm-full/SKILL.md` prints 0.
