<!-- materialized from prompt.md by /ptp:full -->
# Prompt

## Understanding

This is one release of the ptp plugin, in the repo `E:\git\AlmogMaayan\ptp`.

It follows a review of ptp against the claude.dev article "Rethinking Claude Code best practices".

It has three changes, one optional wording pass, and release housekeeping.

1. **Pass effort natively.**  `skills/ptp-run-at-model/SKILL.md` (lines 542-543) says the Agent tool has no effort knob.  That is no longer true.  The section at lines 538-556 will tell the Claude spawn to pass the resolved effort as the Agent tool's `effort` parameter.  The prose directive table and the "soft hint" wording are removed.  The main=codex direction is unchanged.  `workflows/ptp-full-apply.js` changes only if the Workflow `agent()` call accepts an effort option, and that is checked first.  The file's own comment at line 11 says it does not.  If it does, both call sites (lines 134 and 278) pass effort natively.  If it does not, the file stays as it is.  Three local specs (`run-at-model`, `fast-mode`, `full-apply-review-target`) describe effort as a prompt directive.  They are updated to match.
2. **Add CI.**  A new `.github/workflows/<name>.yml` runs `node scripts/ptp-test.js` on pull requests and on pushes to master.  It only runs the suite and reports the result.  It does not block merges.  Requiring the check is a GitHub branch-protection setting, which is outside the repo and outside this request.
3. **Add a version consistency check.**  A new step in `scripts/ptp-test.js` fails when the `plugin.json` and `marketplace.json` versions differ.  It also fails when the README changelog has no row for that version.
4. **Optional wording pass.**  Calm the shouted wording at `commands/plan.md:71`.  Also calm the "NEVER fixes anything" lines in `commands/review.md:133`, `commands/codex-review.md:157`, `commands/codex-review-plan.md:197`, and `commands/codex-review-uncommitted.md:117`.  The meaning stays identical.  Vendored OpenSpec skills are not touched.  A prompt-audit pass is out of scope.
5. **Release housekeeping.**  Bump `plugin.json` and `marketplace.json` from 0.49.0 to 0.50.0.  Add one README changelog row.

## Assumptions

- The user's request counts as the explicit ask to edit plugin and skill files.
- Effort is passed only when one is resolved.  Otherwise the parameter is left out.
- If a test already fails on master (for example prompt-budgets), it is reported and not fixed in this change.
- Spec updates stay local, because `openspec/` is gitignored.
- Work goes on a feature branch cut from master.  Nothing is committed or pushed unless asked.
- This is one change, applied and dual-reviewed.  It is not a multi-slice epic.
- Open question 1: first check whether the Workflow `agent()` call accepts effort.  If it does not, leave `ptp-full-apply.js` alone.
- Open question 2: drop the prose directive once effort is native.  The exception is the workflow, if it cannot take effort.
- Open question 3: CI uses Node LTS only.  A step that cannot run on a clean runner skips itself with a clear message.
- Open question 4: a failure that already exists on master is listed in the change summary as pre-existing and left alone.
- Open question 5: during verification, confirm the new version check's result on its own.  Do not reorder or fix other steps.
- Open question 6: CI triggers on pull requests against master and on pushes to master, on `ubuntu-latest`.
- Open question 7: the optional wording pass is included.

## Source

Captured via /ptp:prompt-write on 2026-12-19.
