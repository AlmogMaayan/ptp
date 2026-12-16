# Tasks — 0057_12_bump-plugin-major-version

Every task is performed and verified by the implementing agent. Paths are repo-relative. `CID` =
`0057_12_bump-plugin-major-version`. Do **not** use a repo-wide search-and-replace on `0.2.38` — the
README changelog row for `0.2.38` is append-only history and must survive unchanged.

## 0. Capture the pre-change baseline

This slice may be applied on a branch that already carries sibling 0057 slices' edits, so every
"did I change only what I meant to" check below compares against the tree **as it was immediately
before task 1.1**, never against `HEAD`.

Note: `/openspec/` is gitignored in this repo, so this change folder's own artifacts never appear in
`git status` or `git diff` — the git-based checks below see only `README.md` and the two manifests.

- [x] 0.1 Before any edit, capture three baselines into a scratch directory (`B=$(mktemp -d)`; record
  the path and reuse it in tasks 2.2 and 3.3). Two of them are **content** captures, not state
  captures, because line counts and porcelain status cannot detect an edit that leaves an
  already-modified file with the same status and the same added/removed counts:
  `cp README.md "$B/README.before"`; `git diff HEAD > "$B/tracked.before.patch"` (the full content of
  every tracked modification, staged and unstaged alike — plain `git diff` would omit staged edits); and
  `git status --porcelain --untracked-files=all | awk '$1=="??"{print $2}' | sort | xargs -r sha256sum > "$B/untracked.before.sha"`
  (empty output is fine and expected on a clean tree). Verify all three files exist and
  `cmp "$B/README.before" README.md` exits zero.

## 1. Bump both manifests in lockstep

- [x] 1.1 In `.claude-plugin/plugin.json`, change the `"version"` value from `"0.2.38"` to `"1.0.0"`,
  leaving every other key, value, and line untouched; verify:
  `node -e "console.log(require('./.claude-plugin/plugin.json').version)"` prints `1.0.0`, and
  `git diff --numstat -- .claude-plugin/plugin.json` shows `1	1` (one line added, one removed).
- [x] 1.2 In `.claude-plugin/marketplace.json`, change the `"version"` value inside `plugins[0]` from
  `"0.2.38"` to `"1.0.0"`, leaving every other key (including `name`, `description`, `source`,
  `author`) untouched; verify:
  `node -e "console.log(require('./.claude-plugin/marketplace.json').plugins[0].version)"` prints
  `1.0.0`, and `git diff --numstat -- .claude-plugin/marketplace.json` shows `1	1`.

## 2. Record the bump in the README version history

- [x] 2.1 In `README.md`, insert one new row immediately below the `|---------|---------|` separator
  of the `## Changelog` table (above the existing `| **0.2.38** |` row), so the table keeps its
  descending order. The row text is:

  `| **1.0.0** | Milestone version bump — the plugin's major component moves from 0.2.38 to 1.0.0 to mark the PTP token-reduction program (epic 0057). This is a deliberate milestone marker, **not** a compatibility break: no command, skill, agent, workflow, or behavior changed with the bump, and PTP publishes no API-compatibility contract tied to its version number. `/ptp:version` and `/ptp:update` resolve and compare versions exactly as before — only the value they read moved (0057_12). |`

  Verify: `grep -n "^| \*\*1\.0\.0\*\* |" README.md` prints exactly one line, and
  `grep -n "^| \*\*" README.md | head -2` shows the `1.0.0` row immediately before the `0.2.38` row.
- [x] 2.2 Confirm the new row did not disturb the surrounding table, measured against the task-0.1
  snapshot rather than `HEAD` (a sibling slice may have edited `README.md` before this one ran):
  verify `diff "$B/README.before" README.md` reports exactly one added line and no removed or
  changed line — i.e. `diff --unchanged-line-format= --old-line-format=- --new-line-format=+ "$B/README.before" README.md`
  prints a single `+` line and no `-` line — and that the added line is the `1.0.0` row.

## 3. Verify lockstep, JSON validity, and that no stale reference remains

- [x] 3.1 Verify the two manifests agree and both parse: run
  `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='1.0.0')throw new Error('drift: '+a+' vs '+b);console.log('lockstep',a)"`
  and confirm it exits zero printing `lockstep 1.0.0`.
- [x] 3.2 Verify no stale occurrence remains outside append-only history: run
  `grep -rn "0\.2\.38" . --exclude-dir=.git --exclude-dir=node_modules` and confirm every hit is
  either inside `README.md`'s changelog history (the unchanged `| **0.2.38** |` row and the new
  `1.0.0` row's own prose reference to it) or inside `openspec/changes/0057_12_bump-plugin-major-version/`
  — no hit under `.claude-plugin/`, `commands/`, `skills/`, `agents/`, `workflows/`, or `scripts/`.
- [x] 3.3 Verify no unintended file was touched **by this change**, by content and relative to the
  task-0.1 baseline (this slice may run on a branch already carrying sibling 0057 slices' edits, and
  a state-only comparison would miss a further edit to a file that was already modified). Recapture
  `git diff HEAD > "$B/tracked.after.patch"` and
  `git status --porcelain --untracked-files=all | awk '$1=="??"{print $2}' | sort | xargs -r sha256sum > "$B/untracked.after.sha"`,
  then run `diff "$B/tracked.before.patch" "$B/tracked.after.patch"` and
  `diff "$B/untracked.before.sha" "$B/untracked.after.sha"`. Confirm every hunk the first diff
  introduces belongs to `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, or
  `README.md`, that no hunk belonging to any other path is added, removed, or altered, and that the
  second diff is empty (no untracked file added, removed, or changed in content).
- [x] 3.4 Verify nothing outside the version value changed in the manifests: run
  `git diff -- .claude-plugin` and confirm the diff contains exactly two changed hunks, each a
  single `-  "version": "0.2.38",` / `+  "version": "1.0.0",` pair with no other altered line.
- [x] 3.5 Verify the version-resolution surfaces still hardcode no version: run
  `grep -rn "0\.2\.38\|1\.0\.0" commands/version.md commands/update.md skills/ptp-version/SKILL.md openspec/specs/version-command/spec.md`
  and confirm it produces no output (exit status 1), so `/ptp:version` behavior is value-independent
  as the spec delta asserts.
- [x] 3.6 Run `npx -y openspec validate 0057_12_bump-plugin-major-version --strict` and confirm it
  passes with no errors.
