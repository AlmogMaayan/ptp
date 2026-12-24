`REF` is `skills/ptp-run-at-model/references/family-default-target.md`.

## 1. Shared rules

- [x] 1.1 In `skills/ptp-run-at-model/behavior-tests.md` add two `requires` assertions on `references/family-default-target.md`: `scored-brainstorm-row`, pattern `\\| brainstorm \\|`, and `scored-brainstorm-member`, pattern `scored on its own`; verify: `node scripts/ptp-skill-behavior-tests.js` names both ids. [prose-exempt: outer session]
- [x] 1.2 In `commands/effort.md`, *Planning-stage rubric* (from 0113_01; stop if absent), add the `brainstorm` row of `design.md`; verify: `grep -c "^| brainstorm |" commands/effort.md` prints 1. [prose-exempt: outer session]
- [x] 1.3 In `REF`, add the `brainstorm` row and the member note of `design.md` to *Scored target*, and point the fan-out paragraph's `brainstorm-decompose` example to it; verify: the harness no longer names the 1.1 ids. [prose-exempt: outer session]
- [x] 1.4 In the audit table of `skills/ptp-run-at-model/SKILL.md`, move `brainstorm` and `brainstorm-only` to the scored-run row, and add the `brainstorm-decompose` members and Phase A of `brainstorm-full`, which stays in the `opus.high` row for its review; verify: `grep -c "brainstorm-decompose" skills/ptp-run-at-model/SKILL.md` prints at least 1. [prose-exempt: model-dispatch readers]

## 2. Commands

- [x] 2.1 `commands/brainstorm.md`: move target resolution after step 1 and before the branch guard, per *Scored target*; print it right before the run; a decompose member does neither; cite that section for every `family default target`; verify: `grep -cE "opus.high|family default target"` prints 0 and `grep -c "Scored target"` prints at least 1. [prose-exempt: brainstorm outer session]
- [x] 2.2 `commands/brainstorm-only.md`: print and cite as in 2.1, but resolve the target per *Scored target* right before the branch guard; verify: the same two greps on that file. [prose-exempt: brainstorm-only outer session]
- [x] 2.3 `commands/brainstorm-decompose.md`: cite *Scored target* for every `family default target` and its built-in; beat 3 scores each unpinned member before the first member starts; print every target, beat 2's included, member lines starting with the slice id; verify: `grep -c "family default target"` prints 0 and `grep -c "opus.high"` prints 3. [prose-exempt: decompose outer session]

## 3. Two targets

- [x] 3.1 In `skills/ptp-brainstorm-full/behavior-tests.md` add `requires` assertions `review-target-0` (input row), `review-target-1` (Phase A at `target`) and `review-target-2` (Phase B at `review-target`), plus a pressure test on scoring Phase B; verify: harness prints `FAIL` for ids 0 and 2. [prose-exempt: ptp-brainstorm-full readers]
- [x] 3.2 `skills/ptp-brainstorm-full/SKILL.md`: make `target` a Phase A input with no built-in and add `review-target` for Phase B, replacing the both-phases rule; give each a source and print it; in `commands/brainstorm-full.md` resolve both after the change id and before the branch guard; verify: the harness prints `PASS ptp-brainstorm-full`. [prose-exempt: brainstorm-full outer session]
- [x] 3.3 `skills/ptp-full/SKILL.md` Phase 0: hand over `target` and `review-target` with their sources, resolved between id allocation and the branch guard, only when Phase 0 runs; verify: `grep -c "review-target" skills/ptp-full/SKILL.md` prints at least 1. [prose-exempt: ptp-full outer session]

## 4. Config and release

- [x] 4.1 `skills/ptp-config/SKILL.md`: set the `models.brainstorm` registry default to `"scored per task"`, and name it beside `models.prompt` wherever 0113_01 names that default; verify: `grep -A5 'key:      "models.brainstorm",' skills/ptp-config/SKILL.md` shows `scored per task`. [prose-exempt: config editor]
- [x] 4.2 `README.md`: in the `models.brainstorm` key row, show `scored per task` and say that brainstorm reviews default to `opus.high`; verify: `grep "models.brainstorm. |" README.md` shows `scored per task`. [prose-exempt: README readers]
- [x] 4.3 Move both `.claude-plugin/` manifests to 0.55.0 and add a top changelog row tagged `0113_02`; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 5. Verification

- [x] 5.1 Verify: `npx -y openspec validate 0113_02_brainstorm-task-target --strict` passes, `node scripts/ptp-test.js 0113_02_brainstorm-task-target` exits 0, and `git status --short` lists no `skills/ptp-review-brainstorm*`, `commands/review-brainstorm*`, `commands/plan*` or `workflows/` path.
