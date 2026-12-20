## 1. Archive command

- [x] 1.1 In `commands/archive.md` step 3, rewrite the "Validation passes" bullet to state the rule of this change's ADDED `archive-and-deploy` requirement, quoting `Requirement text is very long (>500 characters)` exactly and requiring one report line per change naming each tolerated requirement; verify: `grep -c "Requirement text is very long (>500 characters)" commands/archive.md` returns 1.
- [x] 1.2 In `commands/archive.md`, make step 4's gate paragraph, step 6's re-enforce and Report bullets, and the hard rules cite the step-3 validation gate instead of a bare strict run; keep the `/ptp:plan` bounce for a real failure; verify: `grep -c "openspec validate <change-id> --strict" commands/archive.md` returns 1.

## 2. Chained archive skills

- [x] 2.1 In `skills/ptp-archive-and-deploy/SKILL.md`, reword Phase A step 1, the gate's modes (a) and (b), and the "Archive gates reused unweakened" hard rule to name the validation gate `commands/archive.md` step 3 defines, without restating the warning text; verify: `grep -c -e "--strict" -e "very long" skills/ptp-archive-and-deploy/SKILL.md` returns 0.
- [x] 2.2 Make the same three edits in `skills/ptp-archive-and-merge-to-master/SKILL.md`; verify: `grep -c -e "--strict" -e "very long" skills/ptp-archive-and-merge-to-master/SKILL.md` returns 0.

## 3. Release

- [x] 3.1 Set `version` to `0.52.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a `0.52.0` README changelog row tagged `(0111_01)` above the `0.51.1` row; verify: `node scripts/check-version-consistency.js` exits 0.

## 4. Verification

- [x] 4.1 Confirm the scope held; verify: `git diff --name-only` lists none of `commands/apply.md`, `commands/plan.md`, `commands/status.md`, `commands/review-plan.md`, `agents/ptp-apply.md`, `skills/ptp-archive-force/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`.
- [x] 4.2 Run `node scripts/ptp-test.js 0111_01_archive-tolerate-long-requirement-warning`; verify: every step prints `PASS`, including `prompt-budgets`, `agent-types` and `version-consistency`.
- [x] 4.3 Run `npx -y openspec validate 0111_01_archive-tolerate-long-requirement-warning --strict` and `node scripts/ptp-compact-lint.js --workspace <root> --change 0111_01_archive-tolerate-long-requirement-warning --assume-contract=ptp-compact`; verify: validation passes and the linter reports no budget overrun.
