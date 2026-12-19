## 1. Precondition and spec delta

- [x] 1.1 Confirm slice `0107_01_review-loop-fix-check` is applied: `skills/ptp-review-loop/SKILL.md` points to its new `references/` fix-check file; verify: `grep -ci "fix check" skills/ptp-review-loop/SKILL.md` returns at least 1 and the referenced file exists.  If not, stop with this precondition unmet.
- [x] 1.2 In this change's `specs/review-loop/spec.md` ADDED cap requirement, replace the fix-check paragraph and scenarios with slice 1's landed lines word for word (main spec if archived, else slice 1's delta), keeping this slice's default lines and titles; verify: `diff` against slice 1's requirement shows only default lines and requirement or scenario titles.

## 2. Restated defaults

- [x] 2.1 In `skills/ptp-review-loop/SKILL.md`, change the default 5 to 1 in the resolution block (`maxIterations = 5`, `ultimately 5`, `resolve to \`5\``, `default \`5\``), the `MAX_ITERATIONS` row and the cap hard rule, keeping the `"5"` and `5.5` invalid examples; verify: the grep in 4.1 lists nothing in this file.
- [x] 2.2 In `skills/ptp-config/SKILL.md`, set the `review.maxIterations` registry entry to `default:  1`, the unset example to `(default: 1)`, and the integer-kind example to `default: 1`; verify: the grep in 4.1 lists nothing in this file.
- [x] 2.3 Change `default 5` to `default 1` in `commands/review-full.md`, `commands/review-plan-full.md`, and both `skills/ptp-review-brainstorm-full/SKILL.md` sites; verify: `grep -c "default 1"` returns 1 in each command and 2 in the skill.
- [x] 2.4 In `README.md`, set `"maxIterations": 1` in the config example and `` `1` `` in the `review.maxIterations` key-table row; verify: `grep -c '"maxIterations": 1' README.md` returns 1 and `grep -c 'review.maxIterations. | integer ≥ 1 | .1. |' README.md` returns 1.

## 3. Release

- [x] 3.1 Bump `version` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` one minor up from disk, patch 0, and add a top README changelog row: the `review.maxIterations` default is now 1, a config value still wins, set yours with `/ptp:config`, `(0107_02)`; verify: `node -e` prints that version from both files, and the first `grep -n '^| \*\*[0-9]' README.md` line carries it.

## 4. Verification

- [x] 4.1 Prove no skill restates the old cap (the `run-at-model` and rubric requirements): run `grep -rnE "default:? +\`?5\`?\b|ultimately 5|resolve to \`5\`|maxIterations\"?:? *=? *5\b|default 5\b" skills commands agents workflows README.md scripts`; verify: it lists only the three `skills/ptp-backlog-run/SKILL.md` `count:` lines, the `README.md` `count:{count}` row, and any `README.md` changelog row (a line starting `| **`) of an earlier release.
- [x] 4.2 Run `node scripts/ptp-test.js 0107_02_review-max-iterations-default-1`; verify: every step passes except `prompt-budgets`, whose violations all name `backlog-add-multiple` or `backlog-draft-to-ready`.
- [x] 4.3 Run `npx -y openspec validate 0107_02_review-max-iterations-default-1 --strict` and `node scripts/ptp-compact-lint.js --workspace <root> --change 0107_02_review-max-iterations-default-1 --assume-contract=ptp-compact`; verify: validation passes and the linter reports no budget overrun.
