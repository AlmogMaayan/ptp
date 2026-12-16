## 1. Extend the prose-readability rule in the contract owner

- [x] 1.1 In `skills/ptp-artifact-contract/SKILL.md` `## 4`, add part 3 (blank line between every
  prose line), part 4 (plain junior-developer English), and a line that blank/empty lines count
  toward no word, line, or size budget.
  verify: `grep -Eic "blank line" skills/ptp-artifact-contract/SKILL.md` and
  `grep -Eic "junior developer|plain" skills/ptp-artifact-contract/SKILL.md` each print >= 1.
  [prose-exempt: contract readers]

- [x] 1.2 In the same `## 4` section, scope part 3 to prose paragraphs and state it does NOT bind list
  items (including `tasks.md` checkboxes and their continuation lines), fenced code, or table cells.
  verify: `grep -Eic "list item|checkbox" skills/ptp-artifact-contract/SKILL.md` prints >= 1.
  [prose-exempt: ptp writers reading the artifact contract]

## 2. Version and changelog

- [x] 2.1 Set `.claude-plugin/plugin.json` `"version"` to `"0.15.1"`. (Sibling slices 0077_01/0077_02
  already shipped `0.14.4` -> `0.15.0`, so this slice bumps forward from the current `0.15.0` instead
  of the stale `0.14.5` this task was planned against.)
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.15.1')process.exit(1)"`.

- [x] 2.2 Set `.claude-plugin/marketplace.json` `plugins[0].version` to `"0.15.1"`.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.15.1')process.exit(1)"`.

- [x] 2.3 Insert one `**0.15.1**` row atop `README.md`'s `## Changelog` table, above the `**0.15.0**`
  row, summarizing the extended prose-readability rule (0077_03).
  verify: `grep -c "^| \*\*0\.15\.1\*\* |" README.md` prints 1.
  [prose-exempt: README changelog readers]

## 3. Final verification

- [x] 3.1 Verify the whole change: the compact-artifact-contract spec delta validates and the compact
  lint is clean.
  verify: `npx -y openspec validate 0077_03_markdown-readability-and-plain-english --strict` exits 0,
  and `node scripts/ptp-compact-lint.js --assume-contract=ptp-compact --change 0077_03_markdown-readability-and-plain-english`
  reports no keyed-budget overrun.
