`SCRIPT` is `scripts/ptp-stage-record.js`.  `ROLE-TESTS` is `scripts/ptp-apply-role-tests.js`.

`design.md` holds the interface, the field table, the failure rules, the adopted wording and its patterns.  Cases in quotes belong to `node SCRIPT --self-test`.

## 1. The script

- [x] 1.1 Create `SCRIPT` with the `write` job, the usage errors, the field table for all eight kinds and a `--self-test` mode; verify: `node SCRIPT --self-test` passes with cases "every kind", "rejected fields", "usage errors", "missing folder", "quotes and byte order mark" and "code record without a fingerprint".
- [x] 1.2 In `SCRIPT`, add `--update`; verify: `node SCRIPT --self-test` passes with cases "partial update", "update keeps unknown and fingerprint fields" and "update without a usable record", the last covering an absent file, broken JSON, another kind and an unknown state.
- [x] 1.3 In `SCRIPT`, make each failed write remove its temporary file and keep the old record; verify: `node SCRIPT --self-test` passes with cases "failed rename keeps the old file" and "half-written temporary file is removed", each also run with no old record.
- [x] 1.4 In `scripts/ptp-test.js`, add the step `stage-record-self-test` after `openspec-version-check-self-test`, in the step list, header comment, `--help` and `--list`, and name it in the suite paragraph of `README.md`; verify: `node scripts/ptp-test.js` prints `PASS stage-record-self-test`, and `--list` prints the name.

## 2. The lifecycle writers

- [x] 2.1 Make `agents/ptp-apply.md` step 6 and `commands/apply.md` step 5 call `SCRIPT` in place of their write steps, and add the patterns for both files to `ROLE-TESTS`; verify: the new `ROLE-TESTS` assertions for both files pass, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: the apply executor]
- [x] 2.2 Make the *Stage record* bullet of `commands/archive.md` step 6 and section d of `skills/ptp-archive-force/SKILL.md` call `SCRIPT` with the archived folder, keep step 7's check as it is, and add the patterns for both files to `ROLE-TESTS`; verify: the new `ROLE-TESTS` assertions for both files pass. [prose-exempt: the archive run]
- [x] 2.3 Make *Record* items 2 and 4 of `skills/ptp-full/references/opus-recut.md`, and *Shapes* of `skills/ptp-run-at-model/references/authoring-run-records.md`, call `SCRIPT`, and add the patterns for both files to `ROLE-TESTS`; verify: the new `ROLE-TESTS` assertions for both files pass. [prose-exempt: the ptp-full outer session and the authoring runs]

## 3. Release

- [x] 3.1 Set version 0.65.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top `README.md` changelog row tagged `(0118_01)` that names the script, `--update` and the five lifecycle writers; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 4. Verification

- [x] 4.1 Feed each lifecycle record under `openspec/changes/archive/2026-12-*/stages/`, without `kind` and `timestamp`, to `SCRIPT` with a temporary folder; verify: every run exits 0 and the written record equals the original apart from `timestamp`.  Then delete the temporary folder.
- [x] 4.2 Verify: `node scripts/ptp-test.js 0118_01_script-lifecycle-stage-records` exits 0, `npx -y openspec validate 0118_01_script-lifecycle-stage-records --strict` passes, `git status --short -- skills/ptp-review-loop skills/ptp-archive-and-deploy skills/ptp-archive-and-merge-to-master scripts/ptp-check.js` prints nothing, and a grep of both combined archive skills for `temp file|rename|atomic` finds nothing.
