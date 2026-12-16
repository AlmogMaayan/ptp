# Tasks — 0067_06_stale-text-and-version-bump

`CID = 0067_06_stale-text-and-version-bump`. Paths are repo-relative. Do **not** run a repo-wide
replace on `0.7.2` — the README `0.7.2` changelog row is append-only history. `openspec/` is
gitignored, so this change folder never appears in `git status`/`git diff`.

## 1. Bump both manifests in lockstep

- [x] 1.1 In `.claude-plugin/plugin.json`, change `"version"` from `"0.7.2"` to `"0.8.0"`, touching
  no other key.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.8.0')process.exit(1)"`
  exits 0 and `git diff --numstat -- .claude-plugin/plugin.json` shows `1\t1`.
- [x] 1.2 In `.claude-plugin/marketplace.json`, change `plugins[0].version` from `"0.7.2"` to
  `"0.8.0"`, touching no other key.
  verify: `node -e "if(require('./.claude-plugin/marketplace.json').plugins[0].version!=='0.8.0')process.exit(1)"`
  exits 0 and `git diff --numstat -- .claude-plugin/marketplace.json` shows `1\t1`.
- [x] 1.3 Confirm both manifests agree and parse.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.8.0')process.exit(1)"`
  exits 0.

## 2. Record the release as one README changelog row

- [x] 2.1 In `README.md`, insert brainstorm.md's exact `**0.8.0**` row verbatim at the top of the
  `## Changelog` table (above the `**0.7.2**` row); change no existing row.
  verify: `grep -c "^| \*\*0\.8\.0\*\* |" README.md` prints `1`, the row names all of
  `0067_01`–`0067_05`, and the `**0.7.2**` row is unchanged. `[prose-exempt: ptp README readers]`

## 3. Re-word the two role-assuming README review rows

- [x] 3.1 In `README.md`, re-word the `/ptp:review-full` and `/ptp:review-plan-full` rows from "the
  main agent to convergence, then Codex to convergence" to the role-generalized framing — the
  resolved main agent, then the resolved reviewer.
  verify: `grep -c "then Codex to convergence" README.md` prints `0`, and both rows still mention
  "reviewer". `[prose-exempt: ptp README readers]`

## 4. Remove the four now-false claims in ptp-agent-roles

- [x] 4.1 In `skills/ptp-agent-roles/SKILL.md`, delete the Purpose paragraph beginning "**This slice
  (0027_01) only defines the contract.**" (lines 20-22) and the Default-preservation sentence at
  lines 127-129 ("…deliberately inert at the default value."), keeping the byte-identical sentence
  before it.
  verify: `grep -c "only defines the contract\|deliberately inert" skills/ptp-agent-roles/SKILL.md`
  prints `0` and `grep -c "byte-identical" skills/ptp-agent-roles/SKILL.md` prints `1`.
  `[prose-exempt: ptp-agent-roles authors]`
- [x] 4.2 In the same file, drop the trailing "; this slice only names it." clause and the
  "; this skill defines the contract only — no consumer wiring in this slice." clause.
  verify: `grep -c "only names it\|no consumer wiring in this slice" skills/ptp-agent-roles/SKILL.md`
  prints `0`. `[prose-exempt: ptp-agent-roles authors]`

## 5. Confirm no stale version and no unintended file touched

- [x] 5.1 Confirm no stale `0.7.2` remains outside append-only history.
  verify: `grep -rn "0\.7\.2" .claude-plugin commands skills agents workflows scripts` prints
  nothing (exit 1).
- [x] 5.2 Confirm only the four intended files changed.
  verify: `git status --porcelain` lists only `.claude-plugin/plugin.json`,
  `.claude-plugin/marketplace.json`, `README.md`, and `skills/ptp-agent-roles/SKILL.md`.

## 6. Validate

- [x] 6.1 Confirm the `plugin-docs` delta requirement holds — the lockstep bump and the single
  README changelog entry are in place — then run
  `npx -y openspec validate 0067_06_stale-text-and-version-bump --strict`.
  verify: exits 0, no errors.
