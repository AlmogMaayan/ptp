`ROLE` is `node scripts/ptp-apply-role-tests.js`.  `REF` is `skills/ptp-run-at-model/references/dispatch-record.md`.  "ROLE passes for X" means its output has no `FAIL` line naming X.

## 1. Failing assertions first

- [x] 1.1 In `scripts/ptp-apply-role-tests.js`, add `requires` assertions: a link to `dispatch-record.md` in every file that tasks 2.2 and 3.1–4.1 edit; both prompt sentences of `design.md` in `skills/ptp-run-at-model/SKILL.md`; the Claude sentence with `${mdl}` in the workflow; `codex-default` and `never from its own knowledge` in `REF`; verify: `ROLE` exits 1 and names each file.

## 2. Tell each run its model

- [x] 2.1 Create `REF` from `design.md` § Decisions: shapes, `fix` key, value table, omit rule, `codex-default` by link to the "Scored target" section of `family-default-target.md`, and that a run copies values and never from its own knowledge; verify: `ROLE` passes for `REF`, and `grep -c "Scored target" skills/ptp-run-at-model/references/family-default-target.md` prints 1 or more. [prose-exempt: record writers]
- [x] 2.2 In `skills/ptp-run-at-model/SKILL.md`, add the Claude sentence to step 5 part (a) and the Codex sentence to the `$WORK_PROMPT` bullets of *The `main=codex` direction*, with one link to `REF`; verify: `ROLE` passes for that file. [prose-exempt: ptp-run-at-model callers]
- [x] 2.3 In `workflows/ptp-full-apply.js`, add the Claude sentence with `mdl` to `applyPrompt`, just before `effortDirective(eff)`; leave the review prompt and both schemas alone; verify: the `${mdl}` assertion in `scripts/ptp-apply-role-tests.js` passes.

## 3. Write the field

- [x] 3.1 In `agents/ptp-apply.md`, add the model to *Inputs* and `dispatch` to the step 6 JSON example, linking `REF`; in `commands/apply.md`, do the same in step 5's record fields and name `REF` in *Codex work-prompt delivery*; both returns stay unchanged; verify: `ROLE` passes for both, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: apply runs]
- [x] 3.2 In `skills/ptp-review-loop/SKILL.md`, add `dispatch` to the marker JSON example, the field table and both terminal-state marker writes, and to the sentence naming the fields status reads, linking to `REF`; verify: `ROLE` passes for that file, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: the review loop]
- [x] 3.3 Add one `dispatch` bullet, linking to `REF`, to the combined marker write of `commands/review-full.md`, `commands/review-plan-full.md` and `skills/ptp-review-brainstorm-full/SKILL.md`; verify: `ROLE` passes for all three. [prose-exempt: review orchestrators]
- [x] 3.4 In `agents/ptp-review.md`, add one sentence setting `dispatch` in the `stages/code.json` write per `REF`, trimming other words if the body passes 1500; verify: `ROLE` passes for that file, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: ptp-review]
- [x] 3.5 In `commands/review-fix.md` step 7, add a `dispatch` bullet that records the run step 2 dispatched under `fix` per `REF`; keep the no-marker rule for a code review; verify: `ROLE` passes for that file. [prose-exempt: review-fix runs]
- [x] 3.6 Add `dispatch` per `REF` to the stage-record fields in `commands/archive.md` step 6 and `skills/ptp-archive-force/SKILL.md` section d; verify: `ROLE` passes for both. [prose-exempt: archive runs]

## 4. Show it and release it

- [x] 4.1 In `commands/status.md`, add the notes rule from `design.md` § Display to Step D-review and Step D-stage, including the apply-row note, and list `dispatch` among the optional fields that never cause unknown, linking to `REF`; verify: `ROLE` passes for that file. [prose-exempt: status runs]
- [x] 4.2 Set `version` to `0.57.0` in both `.claude-plugin/` manifests, and add a `0.57.0` README changelog row tagged `(0113_04)` on top; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installers]

## 5. Verification

- [x] 5.1 Run `node scripts/ptp-test.js 0113_04_stage-record-run-model` and `npx -y openspec validate 0113_04_stage-record-run-model --strict`; verify: both exit 0.
