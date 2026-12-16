# Tasks — 0082_03_codex-family-model-default

Depends on 0082_01 (the `codex.<family>` registry rows and family membership in `skills/ptp-config/SKILL.md`).  Do not edit `workflows/*.js` or `skills/ptp-run-at-model/references/codex-model-token.md`.

## 1. Tests first (RED)

- [x] 1.1 In `scripts/ptp-single-pass-role-tests.js`, add case `codex-family-default` (`skills/ptp-codex-mode/SKILL.md` requires `gpt-6-astra--high`, `codex\.apply-review`, `lookup chain`; forbids `both keys unset`), and cases `codex-review-cmd`, `codex-review-plan-cmd`, `codex-review-prd-cmd`, `codex-review-uncommitted-cmd` forbidding `both unset yields exactly`; retarget `review-code`/`review-plan` model assertions to `lookup chain`; verify: `node scripts/ptp-single-pass-role-tests.js codex-family-default` fails before 2.1.

- [x] 1.2 In `scripts/ptp-apply-role-tests.js`, add assertions that `skills/ptp-full-apply/SKILL.md` and `skills/ptp-full/SKILL.md` require `codex\.apply-review`; keep every workflow forbid; verify: `node scripts/ptp-apply-role-tests.js` fails on exactly the new assertions.

## 2. Prose sites

- [x] 2.1 In `skills/ptp-codex-mode/SKILL.md`, add the family-entry reader, the per-field lookup chain and the review-kind family map (design.md); rewrite the flag-append rule, the smoke-test paragraph, the telemetry byte-identical sentences and the summary to always send `-m`/`-c`; verify: case `codex-family-default` passes. `[prose-exempt: Codex call-site authors]`

- [x] 2.2 In `skills/ptp-run-at-model/SKILL.md`, make family membership win over tier classification in the `main=codex` sourcing bullets and the Hard rules line; verify: `rg -n "codex\.<family>|gpt-6-astra" skills/ptp-run-at-model/SKILL.md` matches both places. `[prose-exempt: main=codex run callers]`

- [x] 2.3 In `commands/codex-review.md`, `codex-review-plan.md`, `codex-review-prd.md` and `codex-review-uncommitted.md`, show the always-flagged invocation and cite the chain; verify: the four `codex-review-*-cmd` cases pass. `[prose-exempt: Codex override runners]`

- [x] 2.4 Update the Codex-pass wording in `commands/review.md`, `commands/review-plan.md`, `skills/ptp-review-brainstorm/SKILL.md`, `skills/ptp-review-prd/SKILL.md` and `skills/ptp-review-loop/SKILL.md` §(b) and Hard rules; verify: cases `review-code`, `review-plan`, `brainstorm`, `prd` pass. `[prose-exempt: single-pass and loop reviewers]`

- [x] 2.5 Replace "when configured" Codex-flag wording in `commands/review-full.md`, `commands/review-plan-full.md`, `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md` and `agents/ptp-review.md`; verify: the task 3.2 `rg` returns nothing for them. `[prose-exempt: dual-reviewer orchestrators]`

- [x] 2.6 In `skills/ptp-full/SKILL.md` and `skills/ptp-full-apply/SKILL.md`, resolve the Codex review target via the `apply-review` chain; verify: `node scripts/ptp-apply-role-tests.js` passes. `[prose-exempt: full-apply target resolvers]`

- [x] 2.7 In `skills/ptp-config/SKILL.md`, narrow the "no command reads these keys yet" note so it covers no `codex.<family>` entry; verify: `rg -n "no command reads" skills/ptp-config/SKILL.md` prints only lines that name `models.` and not `codex`. `[prose-exempt: /ptp:config editor]`

## 3. Docs and release

- [x] 3.1 In `README.md`, set the Codex model/effort defaults in the config table to the chain and `gpt-6-astra--high`, and drop "not yet consumed" from the five `codex.<family>` rows; bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to `0.18.0` (idempotent with siblings), adding or extending its changelog row; verify: `node -e` asserts both versions equal `0.18.0` and the row exists. `[prose-exempt: plugin users]`

- [x] 3.2 Final gate over the files above: both role-test scripts exit 0; `rg -in "both (keys )?unset|(when|are) configured\)" skills commands agents` returns nothing; `git diff --stat -- workflows skills/ptp-run-at-model/references` is empty; `npx -y openspec validate 0082_03_codex-family-model-default --strict` passes.
