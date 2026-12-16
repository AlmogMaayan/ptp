## 1. Resolver exports

- [x] 1.1 `scripts/ptp-resolve-workspace.js:576-581`: add `findGitRoot`, `findWorkspaceRoot` and `homeDir` to `module.exports` and to the header's export list, changing no behavior; verify: `node scripts/ptp-resolve-workspace.js --self-test` passes, and `node -e` asserts all three exports are functions.

## 2. Learnings script

- [x] 2.1 Create `scripts/ptp-learn.js` with the `--self-test` cases from design.md *Self-test cases*, run against a stub `resolveLearning`; verify: `node scripts/ptp-learn.js --self-test` exits 1 and names the failing cases.
- [x] 2.2 Implement `LEARNING_MODES`, `normalizeLearningMode` (exact match, else `REJECT`) and mode resolution over `configLayers` with default `off`, per design.md *One root*; verify: every self-test mode case passes.
- [x] 2.3 Implement the project path with its `repo`/`cwd` fallback, the user path under `homeDir()`, and `sameFile` per design.md *Same-file detection*; verify: every self-test path and same-file case passes.
- [x] 2.4 Implement the CLI: one JSON line and exit 0, or exit 2 with empty stdout on each usage error in design.md *Interfaces*, the three reserved operation flags included; verify: `node scripts/ptp-learn.js --self-test` exits 0, its `usage-reserved-operation` case included.
- [x] 2.5 `scripts/ptp-test.js`: add step `learn-self-test` (`node scripts/ptp-learn.js --self-test`) after `allocate-epic-self-test`, and in the header comment, `printUsage` and `printList`; verify: `node scripts/ptp-test.js --list` prints `learn-self-test`.

## 3. Skill

- [x] 3.1 Create `skills/ptp-learn/SKILL.md` with a one-sentence description under 25 words. It states the key, the four values and their meanings, the default, exact matching, layered resolution citing `ptp-workspace`, both paths, the named fallbacks, the same-file rule and the script contract; verify: `node scripts/check-prompt-budgets.js` reports exactly the 8 existing violations. [prose-exempt: outer sessions resolving learning-mode]
- [x] 3.2 `skills/ptp-workspace/SKILL.md:414`: add "`learning-mode` with `ptp-learn`" to the key-owner list; verify: `grep -c "learning-mode. with .ptp-learn" skills/ptp-workspace/SKILL.md` prints 1. [prose-exempt: ptp-workspace readers]

## 4. Release

- [x] 4.1 `README.md`: add `ptp-learn` to the Skills list and the learnings resolver self-test to the `ptp-test.js` sentence; verify: `grep -c "ptp-learn" README.md` prints at least 1, and the suite sentence contains `learnings resolver`. [prose-exempt: README readers]
- [x] 4.2 Move `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to the next minor version after the current one; add its changelog row above the top row, tagged `0101_01`; verify: `node -e` asserts both versions are equal and new, and `grep -c` finds one row for it. [prose-exempt: plugin installer and changelog readers]

## 5. Verification

- [x] 5.1 `npx -y openspec validate 0101_01_learn-skill-core --strict` passes; `node scripts/ptp-test.js 0101_01_learn-skill-core` fails only on the 8 existing `prompt-budgets` violations; `git diff --quiet -- commands/` exits 0.
