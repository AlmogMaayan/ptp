## 1. Version-check script

`S` means `scripts/ptp-openspec-version-check.js`.  Interfaces, flow and timeouts are in `design.md`.

- [x] 1.1 Create `S` with stub exports that return wrong values and the `--self-test` cases the spec's self-test requirement lists: `behind`, `equal`, `ahead`, `numeric-order`, `unparseable`, `installed-read-fails`, `registry-read-fails`, `no-workspace`; verify: `node S --self-test` exits 1 and names those failing cases.
- [x] 1.2 Implement `PACKAGE`, `UPDATE_COMMAND`, `parseVersion`, `isBehind`, `updateLine` and `check` in `S` per `design.md` § Script interface and § Data flow; verify: `node S --self-test` prints `PASS <n>`, with every case from 1.1 passing, and exits 0.
- [x] 1.3 Implement `main` in `S`: start directory, the 5-second `unref`'d deadline, the silent exception handlers and the `systemMessage` JSON write; verify: a `node -e` run makes a temp folder holding only an empty `.git` directory, runs `S` with `CLAUDE_PROJECT_DIR` set to it, and asserts exit 0 and empty stdout and stderr.
- [x] 1.4 Run `S` for real in the repo; verify: a `node -e` spawn exits 0 within 6 seconds, and stdout is either empty or one line whose JSON has only a `systemMessage` key containing `npm install -g @fission-ai/openspec@latest`.

## 2. Hook and suite wiring

- [x] 2.1 Create `hooks/hooks.json` per `design.md` § Hook entry; verify: a `node -e` parse asserts one `SessionStart` group, matcher `startup`, `command` `node`, `args[0]` `${CLAUDE_PLUGIN_ROOT}/scripts/ptp-openspec-version-check.js`, `timeout` 10, no `async`, and no `hooks` key in `.claude-plugin/plugin.json`.
- [x] 2.2 In `scripts/ptp-test.js`, add the step `openspec-version-check-self-test` (`node scripts/ptp-openspec-version-check.js --self-test`) right after `learn-self-test`, in `buildSteps`, the header comment, the usage run-order text and `printList`; verify: `node scripts/ptp-test.js --list` prints it on the line after `learn-self-test`.

## 3. README and release

- [x] 3.1 In `README.md`, make the OpenSpec prerequisite cell `npm install -g @fission-ai/openspec`, dropping the `npx -y openspec ...` fallback (npm's `openspec` is an empty placeholder), add one startup-check sentence under that table, and name the self-test in the suite paragraph; verify: `grep -c "npm install -g openspec" README.md` and `grep -c "openspec \.\.\." README.md` print 0.
- [x] 3.2 Set `"version"` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (`plugins[0]`) to the next minor above the value on disk, patch 0; verify: a `node -e` asserts both are equal, end in `.0`, and have a higher minor than `git show HEAD:.claude-plugin/plugin.json`.
- [x] 3.3 Add a changelog row for that version directly above the current top row, naming the startup OpenSpec check, the `@fission-ai/openspec` README fix and ptp's first hook, tagged `(0107_03)`; verify: the first `| **` row under `## Changelog` carries the new version and `0107_03`.

## 4. Verification

- [x] 4.1 Run the checks; verify: `npx -y openspec validate 0107_03_openspec-version-check --strict` passes, and `node scripts/ptp-test.js 0107_03_openspec-version-check` prints `PASS openspec-version-check-self-test` and fails no step other than the existing `prompt-budgets` failure, whose output names no file this change touched.
