## 1. plan-multiple step 4

- [x] 1.1 In `commands/plan-multiple.md` step 4's **Re-cut** bullet, after "that child's direct input.", add: "The parent's `stages/` folder is not moved: it is deleted with the parent."; verify: `grep -c "is not moved: it is deleted with the parent" commands/plan-multiple.md` returns 1. [prose-exempt: /ptp:plan-multiple readers]
- [x] 1.2 Rewrite step 4's "Any other file" sentence as "Any other file the folder holds, except its `stages/` folder, is **moved, never deleted,** into the **first slice's** folder, as before." and add "`stages/` is deleted with the folder and never moved."; verify: `grep -c "except its \`stages/\` folder" commands/plan-multiple.md` returns 1. [prose-exempt: /ptp:plan-multiple readers]
- [x] 1.3 Append to the "**Never delete a parent folder**" hard rule: "A split parent's `stages/` folder is not such an artifact: it is deleted with the parent and never moved (step 4)."; verify: `grep -c "is not such an artifact" commands/plan-multiple.md` returns 1, and `grep -c "the folder stays untouched" commands/plan-multiple.md` still returns 1. [prose-exempt: /ptp:plan-multiple readers]

## 2. ptp-change-selector

- [x] 2.1 In `skills/ptp-change-selector/SKILL.md` §4b rule 1, after the sentence ending "`/ptp:plan-multiple` step 4 uses.", add: "The parent's `stages/` folder is the one exception: it is deleted with the parent, never moved."; verify: `grep -c "the one exception: it is deleted with the parent, never moved" skills/ptp-change-selector/SKILL.md` returns 1. [prose-exempt: change-selector readers]
- [x] 2.2 Append to the §4c **Fresh-split container** bullet: "`/ptp:plan-multiple` deletes the input folder's `stages/` with that folder, never moving it into the container or a slice."; verify: `grep -c "never moving it into the container or a slice" skills/ptp-change-selector/SKILL.md` returns 1. [prose-exempt: change-selector readers]

## 3. Release

- [x] 3.1 Set `version` to `0.44.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top `**0.44.0**` README changelog row saying a split parent's `stages/` is dropped with it on both `/ptp:plan-multiple` split paths, ending `(0106_03)`; verify: `node -e` parses both JSON files and prints `0.44.0` twice, and `grep -c "0.44.0" README.md` returns at least 1. [prose-exempt: release readers]

## 4. Verification

- [x] 4.1 Run `node scripts/check-prompt-budgets.js`; verify: it reports only the 8 baseline violations, all naming `backlog-add-multiple` or `backlog-draft-to-ready`.
- [x] 4.2 Run `node scripts/ptp-skill-behavior-tests.js`, `node scripts/check-agent-types.js` and `node scripts/check-learnings-size-line.js`; verify: each exits 0.
- [x] 4.3 Run `grep -rlE "deleted with the (parent|folder)|into the container or a slice" skills commands agents`; verify: it lists exactly `commands/plan-multiple.md` and `skills/ptp-change-selector/SKILL.md`.
- [x] 4.4 Run `npx -y openspec validate 0106_03_drop-split-parent-stages --strict` and `node scripts/ptp-compact-lint.js --workspace <root> --change 0106_03_drop-split-parent-stages --assume-contract=ptp-compact`; verify: validation passes and the linter reports no budget overrun.
