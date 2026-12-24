`REF` is `skills/ptp-run-at-model/references/authoring-run-records.md`.  `PM` is `commands/plan-multiple.md`.  `SEL` is `skills/ptp-change-selector/SKILL.md`.  `COUNT <text> <file>` is what `grep -ci` prints.

## 1. Shared rules

- [x] 1.1 In `REF`, name beat 2 of `/ptp:plan-multiple` as a capsule writer, drop any text that it records or moves none, and add a "Move rule" section from `design.md`'s first three decisions; verify: `COUNT "Move rule" REF` is 1 or more and `COUNT 0113_05_02 REF` is 0. [prose-exempt: plan-multiple runs]
- [x] 1.2 In `SEL` §4b rule 1, replace the `stages/` sentence with the re-cut move rule of the `change-selector` delta, linking `REF`; verify: `COUNT "parent, never moved" SEL` is 0, and `COUNT brainstorm-run SEL` is 1 or more. [prose-exempt: re-cutting runs]
- [x] 1.3 In `SEL` §4c, fix the *Fresh-split container* `stages/` sentence, add the record to *Capsule*, and in *Member no-write* say "written only by beat 2"; verify: `COUNT "written once" SEL` is 0, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: decomposers]

## 2. The command

- [x] 2.1 In `PM` step 4, apply the move rule to *Re-cut* and *4a*, and make *4b* save the record after the capsule, linking `REF`; verify: `COUNT brainstorm-run PM` is 3 or more, and `COUNT "container's one write" PM` is 0. [prose-exempt: beat-2 runs]
- [x] 2.2 In `PM`'s beat-2 notes, name `REF` in the Codex delivery bullet, and say in the "entire return" bullet that a record problem adds no line; verify: `COUNT authoring-run-records.md PM` is 2 or more. [prose-exempt: beat-2 runs]
- [x] 2.3 In `PM` beat 3, before step 5, add the "Record check" from `design.md`; in safety condition 1, say only beat 2 writes the container, record included; verify: `COUNT "record check" PM` is 1 or more, and `COUNT "written at most once" PM` is 0. [prose-exempt: outer session]
- [x] 2.4 In `PM` step 6, allow the record check as a third report input, name a moved record in the re-cut and container lines, and add a bullet for record gaps and members' notices; verify: `COUNT "record check" PM` is 3 or more. [prose-exempt: outer session]
- [x] 2.5 In `PM`'s delete guards (end of step 4, hard rules), allow the record move, whose failure blocks no delete; verify: `COUNT "never moved" PM` is 0. [prose-exempt: beat-2 runs]

## 3. Release and verification

- [x] 3.1 Set `version` to `0.58.1` in both `.claude-plugin/` manifests, and add a `0.58.1` row tagged `(0113_05_02)` on top of the `README.md` changelog; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installers]
- [x] 3.2 Run `node scripts/ptp-test.js 0113_05_02_plan-multiple-run-records` and `npx -y openspec validate 0113_05_02_plan-multiple-run-records --strict`; verify: both exit 0.
