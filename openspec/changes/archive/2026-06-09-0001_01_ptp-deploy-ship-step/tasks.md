# Tasks — `0001_01_ptp-deploy-ship-step`

> **Authoritative file bodies live in the plan.** The exact content for each new/edited file
> is specified verbatim in `docs/plans/2026-06-09-ptp-deploy.md` (Tasks 1–9). These tasks
> reference those blocks rather than duplicating them (single source of truth — no
> transcription drift). The apply agent MUST read that plan and the design doc
> (`docs/plans/2026-06-09-ptp-deploy-design.md`) first, then write each file to match.
> **The plan is normative for the verbatim file bodies**; if it and these OpenSpec artifacts
> ever diverge, the plan's bodies win for file contents and the two MUST be reconciled.
> **No live deploy** is exercised at any point.

## 1. README — add the `deploy` config block
- [x] Read `README.md` Configuration section (the `codex.mode` subsection ends with the "never silent" paragraph, then `---`).
- [x] Insert the `### deploy` subsection (config JSON + key table for `mergeMethod`/`maxFixRounds`/`workflow`/`inputs`, the "no approval setting — detected not configured" paragraph, and the "missing file/key/unknown value falls back to default" note) immediately before the `---` closing the section — exact content per plan Task 1.
- [x] Verify: `grep -n "### \`deploy\`" README.md` → 1 match; `grep -n "mergeMethod\|maxFixRounds" README.md` → ≥1 each; `grep -n "autoApprove" README.md` → **no matches**; the closing `---` still follows the new block.

## 2. Create the `ptp-deploy` skill (core methodology)
- [x] Create `skills/ptp-deploy/SKILL.md` with the exact content in plan Task 2 — YAML frontmatter (`name: ptp-deploy`, trigger-phrase `description`), then Purpose, The approval reality, Configuration, Branch safety, Preconditions, The pipeline (commit→pr→fix→merge→deploy→deploy-fix→land), Start-phase routing, Terminal report, Hard rules.
- [x] Honor the invariants: approval **detected** (reads `reviewDecision`), **never** `gh pr review --approve`, **never** `--admin`; squash-merge + `--delete-branch`; two bounded fix loops ≤ `maxFixRounds` independently capped; deploy-fixes via `ptp/deploy-fix-*` mini-flows never on base; ends by invoking `ptp-master`; **no** `autoApprove`.
- [x] Verify: `grep -n "^## " skills/ptp-deploy/SKILL.md` shows the sections above; `grep -n "reviewDecision\|maxFixRounds\|ptp-master\|deploy-fix" skills/ptp-deploy/SKILL.md` each present; `gh pr review --approve` and `--admin` appear **only** in negative ("never") context.

## 3. Create the `/ptp:deploy` command wrapper
- [x] Create `commands/deploy.md` with the exact content in plan Task 3 — frontmatter (`description`, `argument-hint`), thin-wrapper body invoking the `ptp-deploy` skill with **start phase `commit`**, Branch safety (special case), Hard rules.
- [x] Verify: `grep -n "start phase \`commit\`\|ptp-deploy\|deploy-pr-approved\|Never self-approves" commands/deploy.md` each present; `grep -n "autoApprove\|--auto" commands/deploy.md` → no matches; `head -4 commands/deploy.md` shows both `description:` and `argument-hint:`.

## 4. Create the `/ptp:deploy-pr-approved` command wrapper
- [x] Create `commands/deploy-pr-approved.md` with the exact content in plan Task 4 — frontmatter, thin-wrapper body invoking the `ptp-deploy` skill with **start phase `merge`**, Branch safety (special case), Hard rules. (It still uses the `ptp-deploy` skill — NOT a separate `ptp-deploy-pr-approved` skill.)
- [x] Verify: `grep -n "start phase \`merge\`\|reviewDecision\|APPROVED" commands/deploy-pr-approved.md` each present; `grep -n "autoApprove\|--auto" commands/deploy-pr-approved.md` → no matches; `head -4` shows frontmatter.

## 5. Document the special case in `ptp-branch-guard`
- [x] Read the "## Which steps run the guard" section of `skills/ptp-branch-guard/SKILL.md` (the read-only list + the `/ptp:master` exception paragraph).
- [x] After the `/ptp:master` exception paragraph, insert the "Deliberate ship-from-a-feature-branch exception — `/ptp:deploy` and `/ptp:deploy-pr-approved`" paragraph (exact content per plan Task 5): not read-only, does not cut a branch, operates on the already-cut feature branch, refuses `master`, deploy-fix sub-flow uses `ptp/deploy-fix-*` mini-flows.
- [x] Verify: `grep -n "ptp:deploy\|ship-from-a-feature-branch" skills/ptp-branch-guard/SKILL.md` present; the existing `/ptp:master` text is untouched.

## 6. Add the ship step to the main `ptp` skill flow
- [x] Read `skills/ptp/SKILL.md` around the `/ptp:master` auxiliary-command paragraph and the never-write-to-master prohibition bullet.
- [x] Add the `/ptp:deploy` auxiliary-command paragraph after the `/ptp:master` paragraph (exact content per plan Task 6).
- [x] Append the clarifying note to the "Never write ptp files … onto `master`" bullet: `/ptp:deploy` is the one documented commit/push/merge exception that still never commits directly to `master` (deploy-fixes via `ptp/deploy-fix-*` mini-flows).
- [x] Verify: `grep -n "ptp:deploy" skills/ptp/SKILL.md` → ≥2 matches.

## 7. Add the two commands to the README command catalog
- [x] Locate where `/ptp:master` is documented in `README.md`.
- [x] Add a "### Shipping — `/ptp:deploy`" subsection covering both `/ptp:deploy` and `/ptp:deploy-pr-approved` (exact content per plan Task 7).
- [x] Verify: `grep -n "ptp:deploy" README.md` → ≥2 catalog matches (plus the Task-1 Configuration references).

## 8. Bump the plugin version to 0.1.4 (lockstep)
- [x] Edit `.claude-plugin/plugin.json` `"version": "0.1.3"` → `"0.1.4"`.
- [x] Edit `.claude-plugin/marketplace.json` `"version": "0.1.3"` → `"0.1.4"`.
- [x] Verify: `grep -h "\"version\"" .claude-plugin/plugin.json .claude-plugin/marketplace.json` → both `"version": "0.1.4"`.

## 9. Final cross-reference consistency check (maps to Success criteria)
- [x] New files exist & non-empty: `ls -la commands/deploy.md commands/deploy-pr-approved.md skills/ptp-deploy/SKILL.md`.
- [x] References consistent: `grep -rn "ptp:deploy\|ptp-deploy\|deploy-pr-approved" commands/ skills/ README.md` — skill name `ptp-deploy`; commands `/ptp:deploy`, `/ptp:deploy-pr-approved`; no stray `ptp-deploy-pr-approved`.
- [x] Branch-guard, main skill, README all mention the commands: `grep -l "ptp:deploy" skills/ptp-branch-guard/SKILL.md skills/ptp/SKILL.md README.md` → all three.
- [x] Dropped knobs gone: `grep -rn "autoApprove\|--auto" commands/ skills/ README.md` → **no matches anywhere**.
- [x] Self-approval never attempted: `grep -rn "gh pr review --approve\|--admin" skills/ptp-deploy/SKILL.md commands/` → matches **only** in negative ("never") context.
- [x] Version lockstep re-confirmed: both files `0.1.4`.
- [x] Reasoning dry-run of the `ptp-deploy` pipeline against the design — confirm each `gh`/`git` invocation is spelled correctly, the approval gate is detected (not configured), and every failure branch STOPs with a next action. **Do NOT** run `gh pr create`/`merge`/`workflow run` against any real repo.
- [x] `npx -y openspec validate 0001_01_ptp-deploy-ship-step --strict` passes.
