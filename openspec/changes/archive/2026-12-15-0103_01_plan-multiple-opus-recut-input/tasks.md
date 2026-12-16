## 1. `commands/plan-multiple.md`

- [x] 1.1 *Inputs*: after the posture paragraph (:24) add one paragraph carrying the `plan-multiple` delta's *Opus re-cut input* text: carried like the posture, never parsed or inferred; beat 1 refuses on its three conditions right after the token parse, before :44's epic allocation; the "implementation already started" STOP unchanged; verify: `grep -c "brainstorms/<id>-brainstorm.md" commands/plan-multiple.md` prints 1.
- [x] 1.2 Modes table (:59-60): the Fresh row keeps its `NEEDS SPLIT` clause and adds "and was passed no opus re-cut input"; the Re-cut row adds "or a planned change id passed the opus re-cut input".  At :62-64 add: a typed, unhalted planned id stays fresh; verify: `grep -c "passed no opus re-cut input" commands/plan-multiple.md` prints ≥ 1.
- [x] 1.3 Beat-2 prompt notes: after the fallback bullet (:128-130) add one bullet: under the opus re-cut input the prompt carries the marker line `opus re-cut: <id>`; verify: `grep -c "opus re-cut: <id>" commands/plan-multiple.md` prints 1.
- [x] 1.4 Step 4 re-cut bullet (:174): add that under the opus re-cut marker `brainstorm.md` instead moves to `openspec/brainstorms/<parent-id>-brainstorm.md`, creating the folder if absent, while `analysis.md` still moves to the first child; verify: `grep -c "brainstorms/<parent-id>-brainstorm.md" commands/plan-multiple.md` prints ≥ 1.
- [x] 1.5 Fallback contract (:207-209): add a last bullet: under the opus re-cut input the outer session invokes no `/ptp:plan`, the folder stays untouched, and step 6 names the id "no split, plan kept"; hard rule :339 adds "except under the opus re-cut input"; verify: `grep -c "no split, plan kept" commands/plan-multiple.md` prints 1.
- [x] 1.6 Step-6 re-cut bullet (:330): name the `openspec/brainstorms/<parent-id>-brainstorm.md` destination under the opus re-cut input.  Hard rule (:342): "A change that returned `NEEDS SPLIT`, or one re-cut under the opus re-cut input, is replaced"; verify: in `commands/plan-multiple.md`, `grep -c "brainstorms/<parent-id>-brainstorm.md"` prints 2 and `grep -c "re-cut under the opus re-cut input"` prints at least 1.

## 2. `skills/ptp-change-selector/SKILL.md`

- [x] 2.1 §4b heading (:216) becomes `` ### 4b. Sub-story allocation (`NEEDS SPLIT` and opus re-cuts only) ``.  The opening sentence (:218-222) adds "or `/ptp:plan-multiple` re-cuts it under the opus re-cut input", and says an opus re-cut always sends `brainstorm.md` to rule 1's brainstorms path; verify: `grep -c "opus re-cut" skills/ptp-change-selector/SKILL.md` prints at least 2.

## 3. Verification

- [x] 3.1 Steps 2-3 stay unchanged; verify: no old-side `@@ -N,M` range of `git diff HEAD -U0 commands/plan-multiple.md` overlaps lines 152-170, and `git diff HEAD --stat` outside `openspec/` names only `commands/plan-multiple.md` and `skills/ptp-change-selector/SKILL.md`.
- [x] 3.2 Run all checks: `npx -y openspec validate 0103_01_plan-multiple-opus-recut-input --strict` passes; `node scripts/check-prompt-budgets.js` prints exactly the 8 baseline `backlog-add-multiple`/`backlog-draft-to-ready` violations; `node scripts/ptp-skill-behavior-tests.js` ends with `OK:`.
