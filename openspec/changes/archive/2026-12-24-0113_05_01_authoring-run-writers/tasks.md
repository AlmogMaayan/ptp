`REF` is `skills/ptp-run-at-model/references/authoring-run-records.md`.  `COUNT <text> <file>` means `grep -c` prints 1 or more.

## 1. The rules

- [x] 1.1 Stop unless `skills/ptp-run-at-model/references/dispatch-record.md` exists.  Create `REF` from `design.md` and the `stage-records` delta; verify: `COUNT brainstorm-run REF`, `COUNT plan-run REF`, `COUNT dispatch-record.md REF`, and each linked path exists. [prose-exempt: authoring runs]
- [x] 1.2 In `skills/ptp-review-loop/SKILL.md`, § Stage-record family, change six-kind to eight-kind and add both kinds to the lifecycle list and the non-deciding sentence, linking `REF`; verify: `COUNT eight-kind` for that file, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: review loop readers]
- [x] 1.3 In `skills/ptp-artifact-contract/SKILL.md` §6, allow the `brainstorm-run` record beside the review markers; verify: `COUNT brainstorm-run` for that file. [prose-exempt: container writers]

## 2. Brainstorm writers

- [x] 2.1 In `commands/brainstorm.md`, add the record to step 7, the "steps 2–8" summary, the only-file hard rule and the Codex delivery paragraph, and the notices to step 8; verify: `COUNT authoring-run-records.md commands/brainstorm.md`. [prose-exempt: brainstorm runs]
- [x] 2.2 In `skills/ptp-brainstorm-full/behavior-tests.md`, add a `requires` assertion `authoring-run-req-0` for `authoring-run-records\\.md`; verify: `node scripts/ptp-skill-behavior-tests.js` exits non-zero and names it. [prose-exempt: Phase A runs]
- [x] 2.3 In `skills/ptp-brainstorm-full/SKILL.md`, add the record to Phase A item 5 and its Codex delivery paragraph, and the notices to the Phase A relay line and report item 1; verify: `node scripts/ptp-skill-behavior-tests.js` exits 0. [prose-exempt: Phase A runs]
- [x] 2.4 In `commands/brainstorm-decompose.md`, add the record to the fresh-split capsule, safety condition 1, the capsule hard rule and the Codex delivery paragraph; add the notices and the capsule-record check to the beat-3 report; verify: `COUNT authoring-run-records.md commands/brainstorm-decompose.md`. [prose-exempt: decompose runs]

## 3. Plan writers

- [x] 3.1 In `commands/plan.md`, link `REF` where step 2(a) writes `brainstorm.md`, say in *Preconditions* that a copied one gets no record, and name `REF` in the Codex delivery paragraph; verify: `COUNT brainstorm-run commands/plan.md`. [prose-exempt: plan runs]
- [x] 3.2 In `commands/plan.md`, validate again after a step-5 trim; in step 6, save `stages/plan-run.json` last before the report, none on failure or `NEEDS SPLIT`, and add the notices to both reports; verify: `COUNT plan-run commands/plan.md`. [prose-exempt: plan runs]
- [x] 3.3 In `skills/ptp-full/SKILL.md`, say in Phase A step 0 that a materialized `brainstorm.md` gets no record, and in *Terminal report* pass on the record notices of Phase 0 and the plan phase; verify: `COUNT brainstorm-run` and `COUNT "record notice"` for that file. [prose-exempt: ptp-full]

## 4. Release and verification

- [x] 4.1 Set `version` to `0.58.0` in both `.claude-plugin/` manifests, add a top `0.58.0` README changelog row tagged `(0113_05_01)`; verify: `node scripts/ptp-test.js 0113_05_01_authoring-run-writers` and `npx -y openspec validate 0113_05_01_authoring-run-writers --strict` exit 0. [prose-exempt: installers]
