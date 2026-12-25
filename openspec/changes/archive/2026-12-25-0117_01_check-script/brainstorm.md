## Decision

Add `scripts/ptp-check.js`, which validates one change, lints it and prints its sizes in one call.  A sizes-only mode prints only the sizes.  Nothing calls the script yet.

The script loads `scripts/ptp-compact-lint.js` as a module and uses its counting, budget and lint functions.  Today that file runs itself on load (`scripts/ptp-compact-lint.js:846`), so it gets a `require.main` guard and exports.

A linter error today ends the whole process (`scripts/ptp-compact-lint.js:167`).  It becomes a thrown error that only the linter's own `main()` turns into exit code 2.  The check script catches it, so the validation result and the sizes are still printed.

## Alternatives

- Start the linter as a child process and read its JSON — rejected: a clean or skipped report holds no counts, so the counting would still have to be shared or copied.
- Tell "failed" from "could not run" by the exit code — rejected: on Windows a missing `npx` and a failed validation both exit with 1.
- Ask OpenSpec for JSON — rejected: the epic fixes the command as `npx -y openspec validate <id> --strict`.
- Test through a fake `openspec` in `node_modules/.bin` — rejected: the fixture runner writes files without the execute bit (`scripts/ptp-skill-behavior-tests.js`, `materializeTree`), so it fails on Linux.

## Assumptions

- The text OpenSpec prints decides a failure: `Change '<id>' has issues`.  Versions 1.8.0 to 2.4.2 print it.  Any other non-zero exit counts as "could not run".
- The tests put a stand-in `npx` first on `PATH` inside a `--self-test` mode, and one fixture case runs that mode.  Several ptp scripts already have such a mode, and `tests/cli/` is found by the test runner.
- `effort.md`, `prompt.md` and `analysis.md` get no row, because the contract gives them no word budget.
- The `brainstorm.md` budget of 400 lives beside the linter's other budgets.  The linter itself does not check it, so its findings stay the same.
- The linter keeps skipping legacy changes.  The check script does not force the compact contract.
