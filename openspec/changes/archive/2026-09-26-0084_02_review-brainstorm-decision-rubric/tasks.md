Rule text, fixture patterns and the release rule are in `design.md`. Harness: `node scripts/ptp-skill-behavior-tests.js`.

## 1. Rubric (test first)

- [x] 1.1 Create `skills/ptp-review-brainstorm/behavior-tests.md` per `design.md` § Interfaces. verify: the harness prints `FAIL ptp-review-brainstorm` lines for the new-check assertions (RED) and no `fixture` or `structure` line.
- [x] 1.2 Edit `## The rubric` and `## Classification` of `skills/ptp-review-brainstorm/SKILL.md` per `design.md` § Decisions; every other section stays byte-identical. verify: `skills/ptp-review-brainstorm/behavior-tests.md` cases pass (`PASS ptp-review-brainstorm`), and `node scripts/ptp-single-pass-role-tests.js brainstorm` exits 0.

## 2. Review-loop pointer (test first)

- [x] 2.1 Add the two `design.md` assertions to `skills/ptp-review-loop/behavior-tests.md`. verify: the harness prints `FAIL ptp-review-loop` for both (RED).
- [x] 2.2 Replace the parenthetical at `skills/ptp-review-loop/SKILL.md:476` with the `design.md` pointer. verify: `skills/ptp-review-loop/behavior-tests.md` cases pass (`PASS ptp-review-loop`).

## 3. Orchestration-unchanged fixtures

- [x] 3.1 Create `skills/ptp-brainstorm-full/behavior-tests.md` per `design.md` § Interfaces, merging into its JSON fence if the file already exists. verify: the harness prints `PASS ptp-brainstorm-full`.
- [x] 3.2 Create `skills/ptp-review-brainstorm-full/behavior-tests.md` per `design.md` § Interfaces. verify: the harness prints `PASS ptp-review-brainstorm-full`.

## 4. Release

- [x] 4.1 Apply the `design.md` § Release version rule to `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`. [prose-exempt: plugin loader] verify: `grep -h '"version"' .claude-plugin/*.json` shows one identical version above 0.19.0.
- [x] 4.2 Add the README changelog row or "(0084_02)" sentence per `design.md` § Release, naming checks A-D, the finding and preference rules, the `:476` pointer and the fixtures. [prose-exempt: README readers] verify: `grep -c '0084_02' README.md` prints at least 1.

## 5. Verification

- [x] 5.1 Run all checks; each must pass:
  - `node scripts/ptp-skill-behavior-tests.js` exits 0,
  - `node scripts/ptp-single-pass-role-tests.js` exits 0,
  - `node scripts/ptp-test.js 0084_02_review-brainstorm-decision-rubric` reports no `FAIL` step except the pre-existing `prompt-budgets` one, and `node scripts/check-prompt-budgets.js` prints no violation line naming a file this slice touches,
  - `npx -y openspec validate 0084_02_review-brainstorm-decision-rubric --strict` passes.
