`LINT` is `scripts/ptp-compact-lint.js`.  `CHECK` is `scripts/ptp-check.js`.  `LINT-CASES` is `tests/cli/compact-lint.json`.  `CASES` is `tests/cli/ptp-check.json`.

`design.md` holds the interface, the row format and the test setup.  Cases in quotes belong to `node CHECK --self-test`.  Cases of the two JSON files run through `node scripts/ptp-skill-behavior-tests.js`.

## 1. The linter as a module

- [x] 1.1 Make `LINT` a linter that can be loaded as a module: throw an exported `LintError` instead of exiting, turn it into exit 2 only in `main()`, guard `main()` with `require.main === module`, and update the header comment; verify: new `LINT-CASES` cases `unsupported-schema-exits-two` and `unreadable-artifact-exits-two` pass, and `node -e "require('./LINT')"` prints nothing and exits 0.
- [x] 1.2 In `LINT`, move the spec-delta sum and the text report lines into shared functions, add the `brainstorm.md` budget constant, and export these with the counting, budget and lint functions; verify: new `LINT-CASES` case `spec-delta-sum-over-budget` passes, pinning the full finding for two capabilities.

## 2. The check script

- [x] 2.1 Create `CHECK` with the size rows, `--sizes-only`, `--path` and a `--self-test` mode; verify: `node CHECK --self-test` passes with cases "story sizes", "legacy TLDR name", "container sizes", "path sizes", "unreadable file row", "unreadable spec delta" and "sizes-only starts no process".
- [x] 2.2 In `CHECK`, add the usage errors of `design.md`, and create `CASES`; verify: `CASES` cases `self-test-passes`, `missing-change-exits-two`, `bad-change-id-exits-two`, `unknown-flag-exits-two`, `path-without-sizes-only-exits-two` and `nothing-to-measure-exits-two` pass.
- [x] 2.3 In `CHECK`, add the validation step with its three results and exit codes; verify: `node CHECK --self-test` passes with cases "validate pass", "validate fail", "npx missing", "exit 1 without a verdict" and "npx runs in the workspace root", the last also comparing the exact arguments.
- [x] 2.4 In `CHECK`, add the lint step between validation and the rows; verify: `node CHECK --self-test` passes with cases "lint findings keep exit 0", "row agrees with finding", "legacy skip prints rows" and "linter error prints rows", each comparing the whole output and the exit code.

## 3. The workspace rule

- [x] 3.1 In `skills/ptp-workspace/SKILL.md` § *The openspec CLI runs with cwd at the resolved root*, add that a script running the CLI itself, such as `scripts/ptp-check.js`, sets the child process working directory to the root it was given; verify: `grep -c "ptp-check.js"` on the file prints 1. [prose-exempt: ptp steps that call the openspec CLI]

## 4. Release

- [x] 4.1 Set version 0.63.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top `README.md` changelog row tagged `(0117_01)` that names the script, its exit codes and its sizes-only mode; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 5. Verification

- [x] 5.1 Unpack `git archive 4672c05 scripts` into a temporary folder and run the old and the new `LINT` with `--path` and `--assume-contract=ptp-compact` on every folder in `openspec/changes/archive/`; verify: output and exit code are identical for each folder.  Then delete the temporary folder.
- [x] 5.2 Verify: `node scripts/ptp-test.js` exits 0, `node CHECK --workspace . --change 0117_01_check-script` starts with `validate: pass` and exits 0, and `git diff --stat 4672c05 -- commands workflows agents scripts/ptp-test.js` is empty.
