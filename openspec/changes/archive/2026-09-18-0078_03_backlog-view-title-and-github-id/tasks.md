## 1. View rendering

- [x] 1.1 In `commands/backlog.md`, extend `## Report` so it states the rendered view shows each entry's
  ticket title and its GitHub board node id (the `/ptp:backlog-edit` selector), and
  never a human issue/PR number, per `specs/backlog/spec.md`.
  verify: `grep -qi "title" commands/backlog.md && grep -qi "node id" commands/backlog.md`.
  [prose-exempt: users reading /ptp:backlog output]

- [x] 1.2 In `skills/ptp-backlog/SKILL.md`, where `/ptp:backlog` renders state, note each entry shows its
  `title` and board node `id` — the GitHub board node id, never a human issue/PR number — in the entries
  table and ready-set rows.
  verify: `grep -qi "board node id" skills/ptp-backlog/SKILL.md` and prose names `title` and ready set.
  [prose-exempt: the /ptp:backlog view renderer]

## 2. README documentation

- [x] 2.1 In `README.md`, update the `/ptp:backlog` command-catalog row and Quick-reference card line so
  both note the view shows each entry's title and GitHub board node id, in each location's existing format.
  verify: the catalog row and quick-reference line each name the title and the board node id.
  [prose-exempt: README readers]

## 3. Version and changelog

- [x] 3.1 Set `.claude-plugin/plugin.json` `"version"` to `"0.16.0"`.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.16.0')process.exit(1)"`.

- [x] 3.2 Set `.claude-plugin/marketplace.json` `plugins[0].version` to `"0.16.0"`.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.16.0')process.exit(1)"`.

- [x] 3.3 Ensure one `**0.16.0**` row heads `README.md`'s `## Changelog` table, naming the `/ptp:backlog`
  title-and-GitHub-id display change (0078_03); if a sibling 0078 slice already created the row, extend its
  prose and preserve the sibling text rather than adding a second row.
  verify: `grep -c "^| \*\*0\.16\.0\*\* |" README.md` prints 1.
  [prose-exempt: README changelog readers]

## 4. Final verification

- [x] 4.1 Verify the whole change: both spec deltas validate and the compact lint reports no keyed-budget
  overrun (verifies `specs/backlog/spec.md`, `specs/plugin-docs/spec.md`, `commands/backlog.md`,
  `skills/ptp-backlog/SKILL.md`, the manifests, and `README.md`).
  verify: `npx -y openspec validate 0078_03_backlog-view-title-and-github-id --strict` exits 0, and
  `node scripts/ptp-compact-lint.js --assume-contract=ptp-compact --change 0078_03_backlog-view-title-and-github-id`
  reports no keyed-budget overrun.
