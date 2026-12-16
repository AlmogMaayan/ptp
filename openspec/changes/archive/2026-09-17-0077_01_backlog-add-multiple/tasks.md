## 1. The command

- [x] 1.1 Add `commands/backlog-add-multiple.md`, mirroring `commands/backlog-add.md`, with the body
  the `backlog` spec delta and `design.md` specify: `## Arguments`, `## Owner` invoking `ptp-backlog`,
  `## Report`, and the one-create-operation-per-description flow.
  verify:
  `grep -q "status: backlog" commands/backlog-add-multiple.md && grep -q "ptp-branch-guard" commands/backlog-add-multiple.md`
  exits 0.
  [prose-exempt: users and the plugin command loader]

## 2. Ownership

- [x] 2.1 In `skills/ptp-backlog/SKILL.md`, add `Owns command: /ptp:backlog-add-multiple` to the
  **Owned commands** block beside the existing `/ptp:backlog-add` and `/ptp:backlog-edit` lines.
  verify: `grep -c "^Owns command: /ptp:backlog-add-multiple$" skills/ptp-backlog/SKILL.md` prints 1.
  [prose-exempt: ptp maintainers resolving command ownership]

## 3. README documentation

- [x] 3.1 Add a `/ptp:backlog-add-multiple` row to `README.md`'s Epic backlog command-catalog table
  (the `| Command | Does |` table holding the `/ptp:backlog-add` row), stating it takes one free-text
  request, creates several entries parked in `Backlog`, and is autonomous.
  verify: `grep -c "ptp:backlog-add-multiple" README.md` is at least 1 and
  `grep -q "backlog-add-multiple" README.md` exits 0.
  [prose-exempt: README readers]
- [x] 3.2 Add a `/ptp:backlog-add-multiple` line to `README.md`'s Quick-reference `Epic backlog`
  block, in the existing arrow-and-comment column format beside the `/ptp:backlog-add` line.
  verify: `grep -c "→ /ptp:backlog-add-multiple" README.md` prints 1.
  [prose-exempt: README readers]

## 4. Version and changelog

- [x] 4.1 Set `.claude-plugin/plugin.json` `"version"` to `"0.15.0"`.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.15.0')process.exit(1)"`.
- [x] 4.2 Set `.claude-plugin/marketplace.json` `plugins[0].version` to `"0.15.0"`.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.15.0')process.exit(1)"`.
- [x] 4.3 Insert one `**0.15.0**` row atop `README.md`'s `## Changelog` table, above the `**0.14.4**`
  row, summarizing the new `/ptp:backlog-add-multiple` command (0077_01).
  verify: `grep -c "^| \*\*0\.15\.0\*\* |" README.md` prints 1.
  [prose-exempt: README changelog readers]

## 5. Final verification

- [x] 5.1 Verify the whole change: the spec delta validates and the compact lint is clean (verifies
  `commands/backlog-add-multiple.md`, `skills/ptp-backlog/SKILL.md`, `README.md`,
  `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`,
  `specs/backlog/spec.md`).
  verify: `npx -y openspec validate 0077_01_backlog-add-multiple --strict` exits 0, and
  `node scripts/ptp-compact-lint.js --assume-contract=ptp-compact --change 0077_01_backlog-add-multiple`
  reports no keyed-budget overrun.
