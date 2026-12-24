`REF` is `skills/ptp-run-at-model/references/family-default-target.md`.  `RAM` is `skills/ptp-run-at-model`.

## 1. Failing assertions first

- [x] 1.1 Stop unless 0113_01, 0113_02 and 0113_03_01 are applied; keep the two `MODIFIED` headings equal to 0113_03_01's; verify: `grep -c "^## Scored target" REF` and `grep -c "^| brainstorm |" commands/effort.md` print 1, and `` grep -c 'models\.plan`' REF `` prints 1+. [prose-exempt: OpenSpec archive]
- [x] 1.2 In `RAM/behavior-tests.md`, add `requires` assertions on `references/family-default-target.md`: `scored-plan-row`, pattern `\\| plan \\|`, and `scored-plan-member`, pattern `plan-multiple. member needing a score`; verify: `node scripts/ptp-skill-behavior-tests.js` exits non-zero naming both ids. [prose-exempt: outer session]
- [x] 1.3 There, add the pressure test `an epic brainstorm is scored for a story`: only the container holds `brainstorm.md`, and the member's slice scope must be scored; verify: `grep -c "Pressure test: an epic brainstorm" RAM/behavior-tests.md` prints 1. [prose-exempt: outer session]

## 2. Shared rules

- [x] 2.1 In `commands/effort.md`, *Input and floor*, add the plan row and paragraph of `design.md`; verify: `grep -c "^| plan |" commands/effort.md` prints 1. [prose-exempt: scorers]
- [x] 2.2 In `REF`, apply the row, member note and bullet of `design.md` to *Scored target*, and make § *Plan target* cite it, not `opus.high` or `built-in`, for unpinned Claude runs' target and printed source; verify: `node scripts/ptp-skill-behavior-tests.js` exits 0. [prose-exempt: outer sessions]
- [x] 2.3 In `RAM/SKILL.md`, name `plan` and the `plan-multiple` members in the scored-run audit row only (beat 2 stays in the `opus.high` row), and show the plan target's built-in as scored in the target table; verify: `grep -cE "plan-multiple.*No fixed target to downgrade" RAM/SKILL.md` prints 1 and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: model-dispatch readers]

## 3. Commands

- [x] 3.1 In `commands/plan.md`, score an unpinned run per `REF` § *Scored target*, after step 1's id and before the branch guard; under `main=codex` score nothing and keep the `opus.high` literal; verify: `grep -c "Scored target" commands/plan.md` prints 1+. [prose-exempt: outer session]
- [x] 3.2 In `commands/plan-multiple.md` step 5c, score each unpinned member on its own per `REF` § *Scored target*, before the first starts, same `main=codex` rule; beat 2 unchanged; verify: `grep -c "Scored target" commands/plan-multiple.md` prints 1+. [prose-exempt: outer session]

## 4. Config and release

- [x] 4.1 In `skills/ptp-config/SKILL.md`, set the `models.plan` registry default to `"scored per task"`, and name it beside `models.prompt` where that default is explained; verify: `grep -A5 'key:      "models.plan",' skills/ptp-config/SKILL.md` shows it. [prose-exempt: config editor]
- [x] 4.2 In `README.md`, show `scored per task` as the `models.plan` default; set both `.claude-plugin/` manifests to `0.56.1` with a top changelog row tagged `(0113_03_02)`; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: README readers]

## 5. Verification

- [x] 5.1 Verify: `node scripts/ptp-test.js 0113_03_02_plan-score-target` and `npx -y openspec validate 0113_03_02_plan-score-target --strict` exit 0.
