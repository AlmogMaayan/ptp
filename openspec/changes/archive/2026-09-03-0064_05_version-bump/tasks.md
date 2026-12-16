# Tasks — 0064_05_version-bump

`CID = 0064_05_version-bump`. Paths are repo-relative. Every task is performed and verified by the
implementing agent. Do **not** use a repo-wide search-and-replace on `0.6.2` — the README changelog
row for `0.6.2` is append-only history and must survive unchanged. Note `openspec/` is gitignored,
so this change folder's artifacts never appear in `git status`/`git diff`.

## 1. Bump both manifests in lockstep

- [x] 1.1 In `.claude-plugin/plugin.json`, change the `"version"` value from `"0.6.2"` to `"0.7.0"`,
  leaving every other key, value, and line untouched.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.7.0')process.exit(1)"`
  exits 0, and `git diff --numstat -- .claude-plugin/plugin.json` shows `1\t1`.
- [x] 1.2 In `.claude-plugin/marketplace.json`, change `plugins[0].version` from `"0.6.2"` to
  `"0.7.0"`, leaving every other key untouched.
  verify: `node -e "if(require('./.claude-plugin/marketplace.json').plugins[0].version!=='0.7.0')process.exit(1)"`
  exits 0, and `git diff --numstat -- .claude-plugin/marketplace.json` shows `1\t1`.
- [x] 1.3 Confirm the two manifests agree and both parse.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.7.0')process.exit(1)"`
  exits 0.

## 2. Record the release as one README changelog row

- [x] 2.1 In `README.md`, insert brainstorm.md's exact `**0.7.0**` row verbatim at the top of the
  `## Changelog` table (above `| **0.6.2** |`); modify no existing row.
  verify: `grep -c "^| \*\*0\.7\.0\*\* |" README.md` prints `1`, that row contains both `tdd` and
  `advisory | mandatory`, and the `**0.6.2**` row is unchanged.
- [x] 2.2 Confirm no §Configuration table row was added here (that row is `0064_01`'s scope) and no
  other README section changed.
  verify: `git diff -- README.md` shows exactly one added line (the `0.7.0` row) and no removed or
  otherwise-changed line; the added line is inside the `## Changelog` table, not the
  §Configuration table.

## 3. Confirm no stale version reference and no unintended file touched

- [x] 3.1 Confirm no stale `0.6.2` remains outside append-only history.
  verify: `grep -rn "0\.6\.2" .claude-plugin commands skills agents workflows scripts` produces no
  output (exit 1) — every remaining `0.6.2` is either the README changelog history row or inside
  this change folder.
- [x] 3.2 Confirm only the three intended files changed.
  verify: `git status --porcelain` (openspec/ is gitignored) lists only `.claude-plugin/plugin.json`,
  `.claude-plugin/marketplace.json`, and `README.md` as modified — no other tracked path.

## 4. Validate the change

- [x] 4.1 Confirm the `plugin-docs` delta's requirement holds — the lockstep bump and single README
  changelog entry are in place — then run `npx -y openspec validate 0064_05_version-bump --strict`.
  verify: exits 0, no errors. The minimal `plugin-docs` delta is required — `--strict` needs one
  delta (the `0057_12` precedent).
