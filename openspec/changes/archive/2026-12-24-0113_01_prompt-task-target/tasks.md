`REF` is `skills/ptp-run-at-model/references/family-default-target.md`.

## 1. Failing assertions first

- [x] 1.1 In the json fence of `skills/ptp-run-at-model/behavior-tests.md`, add `requires` assertions `scored-0` to `scored-3` with `"file": "references/family-default-target.md"` for `## Scored target`, `Planning-stage rubric`, `### Printing the target` and `codex-default`, and `scored-skill` on `SKILL.md` for `scored per task`; verify: `node scripts/ptp-skill-behavior-tests.js` exits non-zero and names the five ids. [prose-exempt: outer session]
- [x] 1.2 In that file, add the pressure test `an unclear request is scored as easy`: a request hides its reach, and the required result is `opus.high`; verify: `grep -c "Pressure test: an unclear request" skills/ptp-run-at-model/behavior-tests.md` prints 1. [prose-exempt: outer session]

## 2. Shared rules

- [x] 2.1 Append the *Planning-stage rubric* text of `design.md`, prompt stage included, to `commands/effort.md`; in its **Mode** paragraph change "at the end of this file" to "below" and exclude it from both modes; verify: `grep -c "^## Planning-stage rubric" commands/effort.md` prints 1 and `grep -c "at the end of this file" commands/effort.md` prints 0. [prose-exempt: outer session]
- [x] 2.2 Insert the *Scored target* text of `design.md` into `REF` after *Resolution*; verify: `node scripts/ptp-skill-behavior-tests.js` no longer names `scored-0` to `scored-3`. [prose-exempt: outer session]
- [x] 2.3 In `REF`, limit the three `opus.high` fallback statements of *Resolution* to unscored runs, pointing to *Scored target*, and say in *Not a downgrade* that a scored target is not one; verify: `grep -c "Scored target" REF` prints at least 4. [prose-exempt: outer session]
- [x] 2.4 In `skills/ptp-run-at-model/SKILL.md`, limit `opus.high` to unscored runs in the target table's family row, and say in *Choosing a target* that a target scored per task is not a downgrade; verify: `node scripts/ptp-skill-behavior-tests.js` exits 0. [prose-exempt: model-dispatch readers]
- [x] 2.5 In that file's audit table, move `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`, `ptp-prompt-draft` and `ptp-prompt-new` from the `opus.high` row to a new row for the five restatement runs, verdict "No fixed target to downgrade; judgment-carrying."; verify: `grep -c "No fixed target to downgrade" skills/ptp-run-at-model/SKILL.md` prints 3. [prose-exempt: model-dispatch readers]

## 3. Prompt skills

- [x] 3.1 In `skills/ptp-prompt-draft/SKILL.md`, replace the `family default target` mentions and the `opus.high` fallback with `REF` § *Scored target*, and have *Run at model* step 5 print the target by that section's rule; verify: `grep -cE "family default target|opus.high"` prints 0 and `grep -c "Scored target"` prints at least 3. [prose-exempt: ptp-prompt-draft readers]
- [x] 3.2 In `skills/ptp-prompt-new/SKILL.md` step 4, cite `REF` § *Scored target* for the main run's target and printed line; verify: `grep -c "Scored target" skills/ptp-prompt-new/SKILL.md` prints at least 1. [prose-exempt: ptp-prompt-new readers]
- [x] 3.3 In `skills/ptp-prompt-full/SKILL.md`, apply `design.md`: step 3 resolves a scored restatement target and an unscored review target, a token setting both; steps 4 and 6 use and print them; the payload's running target is the review target; target lines are allowed before the relay; verify: `grep -c "review target"` prints at least 3. [prose-exempt: ptp-prompt-full readers]

## 4. Config and release

- [x] 4.1 In `skills/ptp-config/SKILL.md`, set the `models.prompt` registry default to `"scored per task"`, and match the `kind = string` prompt line and the `models.<family>` bullet to it; verify: `grep -c "scored per task" skills/ptp-config/SKILL.md` prints at least 3. [prose-exempt: config users]
- [x] 4.2 In `README.md`, show `scored per task` as the `models.prompt` default; set both `.claude-plugin/` manifests to `0.54.0` and add its changelog row, tagged `(0113_01)`, above `0.53.0`; verify: `node scripts/check-version-consistency.js` exits 0 and `grep "models.prompt. |" README.md` shows `scored per task`. [prose-exempt: README readers]

## 5. Verification

- [x] 5.1 Run `node scripts/ptp-test.js 0113_01_prompt-task-target` and `npx -y openspec validate 0113_01_prompt-task-target --strict`; verify: both exit 0.
