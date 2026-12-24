`S` is `commands/status.md`.  Every rule comes from the `status` delta and `design.md`.

## 1. Notes in the status command

- [x] 1.1 In `S` Step A, container branch, add a bullet: when the rendered container's `stages/brainstorm-run.json` resolves under Step D-stage, add its `brainstorm run:` note, else nothing.  Add `stages/plan-run.json` to the do-not-read list; verify: `grep -c "stages/brainstorm-run.json" commands/status.md` and `grep -c "stages/plan-run.json" commands/status.md` print 1 or more. [prose-exempt: status runs]
- [x] 1.2 In `S` Step D, after the plan-row note rule, add an **Authoring-run note rule**: both note texts, the `ran at` suffix, the folder each record is read from, silence on unknown, and no other effect; verify: `grep -c "Authoring-run note rule" commands/status.md` and `grep -c "plan run: completed" commands/status.md` print 1 or more. [prose-exempt: status runs]
- [x] 1.3 In `S` Step D-stage, add both kinds to the opening sentence, the kind list, the vocabulary (`completed` for each) and the enumerated kinds under "Unrecognized extra files", and say that unknown gives no note; verify: `sed -n '/^##### Step D-stage/,/^#### Step E/p' commands/status.md | grep -c "brainstorm-run"` prints 3 or more. [prose-exempt: status runs]
- [x] 1.4 In `S` Step F, add each note to the Signal / Notes cell of the brainstorm and plan rows, pointing to the Authoring-run note rule; verify: `grep -cE "^\| (brainstorm|plan) \|.*Authoring-run note rule" commands/status.md` prints 2. [prose-exempt: status runs]
- [x] 1.5 In `S` Hard rules, change "all six kinds" to "all eight kinds", and add both records to the lifecycle list and the brainstorm and plan runs to the writer list; verify: `grep -c "all eight kinds" commands/status.md` prints 1, and `grep -c "all six kinds" commands/status.md` prints 0. [prose-exempt: status runs]

## 2. Release

- [x] 2.1 Set `version` to `0.58.2` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a `0.58.2` README changelog row tagged `(0113_05_03)` on top; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installers]

## 3. Verification

- [x] 3.1 Run `node scripts/ptp-test.js 0113_05_03_status-authoring-run-notes` and `npx -y openspec validate 0113_05_03_status-authoring-run-notes --strict`; verify: both exit 0.
