`REF` is `skills/ptp-run-at-model/references/family-default-target.md`.  `PM` is `commands/plan-multiple.md`.  `RAM` is `skills/ptp-run-at-model/SKILL.md`.

## 1. Baseline and failing assertions

- [x] 1.1 Stop unless 0113_01 and 0113_02 are applied; sync the *Family commands resolve…* delta with 0113_01's, keeping this slice's two edits; verify: `grep -c "^### Printing the target" REF` and `grep -c "^| brainstorm |" commands/effort.md` each print 1, and `npx -y openspec validate 0113_03_01_plan-model-pin --strict` passes. [prose-exempt: archive readers]
- [x] 1.2 In the json fence of `skills/ptp-run-at-model/behavior-tests.md`, add assertions on `references/family-default-target.md`: `plan-target-0` requires `## Plan target`, `plan-target-1` requires `models\\.plan\\b(?!-)`, `plan-target-2` forbids `codex\\.plan\\b(?!-)`; verify: `node scripts/ptp-skill-behavior-tests.js` exits non-zero naming `plan-target-0` and `plan-target-1`. [prose-exempt: outer session]

## 2. Shared rule

- [x] 2.1 In `REF`, add `## Plan target` after *Scored target* per `design.md`; verify: `node scripts/ptp-skill-behavior-tests.js` exits 0. [prose-exempt: outer session]
- [x] 2.2 In `REF`, let *Commands that stay at their current targets* name only beat 2 of `/ptp:plan-multiple` and no `/ptp:plan`, and *Not a downgrade* include `models.plan`; verify: `grep -c 'models\.plan`' REF` prints 2+. [prose-exempt: outer session]
- [x] 2.3 In `RAM`'s target table, leave only `plan-multiple` beat 2 at `opus.high` and add a planning row citing `REF` § *Plan target*; verify: `grep -c "Plan target" RAM` prints 1+. [prose-exempt: outer session]

## 3. Commands

- [x] 3.1 In `commands/plan.md`, resolve the target after step 1's id and before the branch guard, then print and pass it, per `REF` § *Plan target*; verify: `grep -c "Plan target" commands/plan.md` prints 1+ and `grep -c 'at `opus.high`' commands/plan.md` prints 0. [prose-exempt: outer session]
- [x] 3.2 In `PM`, read `models.plan` in beat 1, run step 5c members at the plan target, print every target, and add the `fast:` note rule, per `design.md`; verify: `grep -c "Plan target" PM` prints 1+ and `grep -cE 'at `opus.high` with|Members run at the' PM` prints 0. [prose-exempt: outer session]
- [x] 3.3 In `skills/ptp-full/SKILL.md`, correct the plan-phase sentences of *Inputs* and *Model/effort posture*: decompose at `opus.high`, members at the plan target; verify: `grep -c "plan target" skills/ptp-full/SKILL.md` prints 2+. [prose-exempt: outer session]

## 4. Config and release

- [x] 4.1 In `skills/ptp-config/SKILL.md`, add registry entry, menu line 36 and a selection bullet for `models.plan`, name it in the `models.<family>` validation, parent and error rules, and change the count to thirty-six; verify: `grep -c 'models\.plan`' skills/ptp-config/SKILL.md` prints 3+ and `grep -c "thirty-six" skills/ptp-config/SKILL.md` prints 1. [prose-exempt: config editor]
- [x] 4.2 In `README.md`, add a `models.plan` row after `models.brainstorm-scout`; set both `.claude-plugin/` manifests to `0.56.0` with a top changelog row tagged `(0113_03_01)`; verify: `node scripts/check-version-consistency.js` exits 0 and `grep -c "models.plan. |" README.md` prints 1. [prose-exempt: README readers]

## 5. Verification

- [x] 5.1 Verify: `npx -y openspec validate 0113_03_01_plan-model-pin --strict`, `node scripts/check-prompt-budgets.js` and `node scripts/ptp-test.js 0113_03_01_plan-model-pin` exit 0, and `node scripts/ptp-superpowers-invocation-gate.js` prints `PASS`.
