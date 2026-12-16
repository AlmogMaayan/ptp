# Tasks — 0065_01_model-effort-override-token

`CID = 0065_01_model-effort-override-token`. Paths are repo-relative. `openspec/` is gitignored, so
this change folder never appears in `git status`. Do not restate the token grammar anywhere — every
edit references `ptp-run-at-model`'s "Optional caller-side `model:` override token" section.

## 1. skills/ptp-analyze/SKILL.md — parse-and-strip + resolved target

- [x] 1.1 In `## Run at model`, add the `model:` parse-and-strip as the first outer-session step, ahead
  of `ptp-branch-guard` — outcomes: absent → `opus.high`; one valid → strip + use; invalid/duplicate →
  STOP reporting candidate(s) + enums; **reference** `ptp-run-at-model` for grammar.
  verify: `grep -n "model:" skills/ptp-analyze/SKILL.md` shows it above the guard.
  [prose-exempt: /ptp:analyze outer-session dispatch]
- [x] 1.2 In `## Run at model`, change "invoke `ptp-run-at-model` once at target `opus.high`" to invoke
  it at the **resolved target** (`opus.high` by default, or the valid override).
  verify: `grep -n "resolved target" skills/ptp-analyze/SKILL.md` matches and no
  `once at target .opus.high.` literal remains (`grep -c "once at target"` prints `0`).
  [prose-exempt: /ptp:analyze outer-session dispatch]
- [x] 1.3 In `## Run at model`, change the main-run prompt clause "the raw subject text (unmodified…)"
  to the **token-stripped** subject text.
  verify: `grep -n "token-stripped subject" skills/ptp-analyze/SKILL.md` matches and
  `grep -c "raw subject text" skills/ptp-analyze/SKILL.md` prints `0`.
  [prose-exempt: /ptp:analyze outer-session dispatch]
- [x] 1.4 Update the `## Purpose` "Model dispatch target" paragraph and the frontmatter `description` so
  the target reads as `opus.high`-by-default-or-override, not a bare hardcoded `opus.high`.
  verify: `grep -n "default" skills/ptp-analyze/SKILL.md` shows the Purpose paragraph naming the
  overridable default. [prose-exempt: readers of ptp-analyze Purpose]

## 2. commands/analyze.md — non-normative advertisement only

- [x] 2.1 Add the optional token to the frontmatter `argument-hint` and one `## Arguments` pointer line
  naming the owning skill; restate no grammar or dispatch policy; keep only `## Arguments`/`## Owner`/
  `## Report`.
  verify: `grep -n "model:" commands/analyze.md` matches, and `grep -cE "^## " commands/analyze.md`
  prints `3` (exactly the three sections). [prose-exempt: /ptp:analyze users]

## 3. skills/ptp-run-at-model/SKILL.md — supporting-callers enumeration

- [x] 3.1 In `## Optional caller-side model: override token`, extend the "As of this writing, …support
  this token" sentence to also list `/ptp:analyze` (and its skill `skills/ptp-analyze`).
  verify: `grep -n "/ptp:analyze" skills/ptp-run-at-model/SKILL.md` matches inside that section.
  [prose-exempt: ptp-run-at-model supporting callers]

## 4. README + version bump (lockstep)

- [x] 4.1 In `README.md` "## Per-invocation switches", add `/ptp:analyze` to the `model:` row's
  "Accepted by" cell.
  verify: `grep -nE "model:<model>\.<effort>.*analyze" README.md` prints one line.
  [prose-exempt: README readers]
- [x] 4.2 In `.claude-plugin/plugin.json`, change `"version"` from `"0.7.0"` to `"0.7.1"`, leaving
  every other key untouched.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.7.1')process.exit(1)"`
  exits 0.
- [x] 4.3 In `.claude-plugin/marketplace.json`, set `plugins[0].version` to `"0.7.1"` (same value).
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.7.1')process.exit(1)"`
  exits 0.
- [x] 4.4 Insert one `**0.7.1**` row at the top of `README.md`'s `## Changelog` table (above the
  `**0.7.0**` row), describing `/ptp:analyze` gaining the `model:` override; modify no existing row.
  verify: `grep -c "^| \*\*0\.7\.1\*\* |" README.md` prints `1` and the row names `/ptp:analyze`.

## 5. Validation

- [x] 5.1 Run `npx -y openspec validate 0065_01_model-effort-override-token --strict`.
  verify: exits 0, no errors.
- [x] 5.2 Gate: re-run the 4.2/4.3 node assertions and
  `grep -n "/ptp:analyze" skills/ptp-run-at-model/SKILL.md README.md`; confirm analyze is enumerated in
  the run-at-model token section and the switches table, the token is parsed before the branch guard in
  `skills/ptp-analyze/SKILL.md`, and no grammar is restated there or in `commands/analyze.md`.
  verify: both greps match and the node assertions exit 0.
