`FP` is `scripts/ptp-code-fingerprint.js`.  `RECORD` is `scripts/ptp-stage-record.js`, which `0118_01_script-lifecycle-stage-records` creates.  `REF` is `skills/ptp-review-loop/references/code-marker-fingerprint.md`.

`design.md` holds the git arguments, the output line and the test setup.  Every case in quotes is added to `node RECORD --self-test`.  The case "fingerprint equals the reference commands" covers staged, unstaged, untracked, deleted, renamed, non-ASCII and glob-character paths.

## 1. Compute the fingerprint

- [x] 1.1 Create `FP` with the footprint digest and the composite value of `REF`, computed from given lists and inputs, and exported for the tests; verify: `RECORD` case "older marker digests" passes, using the lists and inputs recorded in `openspec/changes/archive/2026-12-15-0103_01_plan-multiple-opus-recut-input/stages/code.json`, copied into the test.
- [x] 1.2 In `FP`, export a function that takes the change folder, captures the footprint and computes all digests; `RECORD write --kind code` adds its result right before the write; verify: `RECORD` cases "fingerprint equals the reference commands", "byte order of paths" and "main as base branch" pass.
- [x] 1.3 In `FP`, end the three git calls with the path rule of `design.md` and remove the `GIT_*_PATHSPECS` variables; verify: `RECORD` cases "stages folders excluded", "archived stages kept", "workspace below the root", "second write gives the same value" and "literal pathspec variable ignored" pass.
- [x] 1.4 In `FP`, keep the scoped diff one call of fixed length and lift the output limit of Node; verify: `RECORD` cases "large path set" and "configured file order" pass.  The first uses tracked names longer than 32,767 characters in total and a diff over 1 MB.
- [x] 1.5 In `FP`, accept an empty footprint, a missing contract file, a missing `specs/` folder and a caller that starts in a subfolder; verify: `RECORD` cases "empty footprint", "missing contract file", "missing specs folder" and "started from a subfolder" pass.

## 2. Failure and input rules

- [x] 2.1 In `FP` and `RECORD`, turn every computation error into the omitted line of `design.md`; verify: `RECORD` cases "no git", "not a repository", "no base branch", "no merge base", "damaged index", "missing base object", "unreadable contract file", "nested repository", "path list changed", "LF path" and "invalid UTF-8 path" pass, each checking record, line and exit code.
- [x] 2.2 In `RECORD`, refuse a passed `fingerprint`, keep the recorded one on `--update`, update the header comment and make "code record without a fingerprint" expect the omitted line and "update adds no fingerprint" expect `fingerprint: none`; verify: that case and "caller fingerprint refused", "update keeps the fingerprint", "update adds no fingerprint" and "other kinds start no process" pass.

## 3. Release

- [x] 3.1 Set version 0.66.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top `README.md` changelog row tagged `(0118_02)` that names the computed fingerprint, the omitted-field line and the refused input; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 4. Verification

- [x] 4.1 Verify `FP` and `RECORD`: `node scripts/ptp-test.js` and `npx -y openspec validate 0118_02_script-code-marker-fingerprint --strict` exit 0, and `grep -rlF ptp-code-fingerprint.js commands skills agents workflows` prints nothing.
