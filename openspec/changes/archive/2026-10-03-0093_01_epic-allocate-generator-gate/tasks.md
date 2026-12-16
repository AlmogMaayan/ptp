## 1. Self-test isolation

- [x] 1.1 `scripts/ptp-allocate-epic.js` `runSelfTest`: create an empty home in the run's temp dir, set `PTP_HOME_DIR` to it, and add `PTP_HOME_DIR` to the saved and restored variables.  `makeFixture` writes `{"epic-id-generator":"github"}` to `<ws>/.claude/ptp/config.json` unless `spec.generator` overrides it (`null` writes none); verify: `node scripts/ptp-allocate-epic.js --self-test` exits 0, every existing case `ok`.

## 2. Key cases first

Write these cases per `design.md` § Self-test and watch them fail before section 3.

- [x] 2.1 Default case: with `generator: null`, a remote holding `refs/ptp/epics/0007` and local `0005`, the CLI prints `0006` with empty stderr and no new ref, and an in-process `allocate` under `spawnRecorder` records zero spawns.  A no-remote `self` fixture also leaves stderr empty; verify: `--self-test` reports both `not ok`.
- [x] 2.2 Resolution cases: a plain temp dir outside any git repository holding `openspec/changes/0003_01_a` prints `0004`.  `resolveGenerator` returns `self`/`default` for the values `5`, `null` and ` github`.  A nested fixture with project `github` and workspace `GitHub` returns `github`/`project` and claims a ref; verify: `--self-test` reports them `not ok`.
- [x] 2.3 Layering case: in a nested fixture with a case-local `PTP_HOME_DIR`, global `github` under project `self` resolves `self`/`project`, and adding workspace `github` resolves `github`/`workspace`.  Restore the run's home in a `finally`; verify: `--self-test` reports it `not ok`.
- [x] 2.4 Seed case: `--seed` with no key exits 1, empty stdout, stderr exactly `ptp-allocate-epic: --seed needs epic-id-generator set to github, and it resolves to self (default)` plus a newline, and no ref.  In process, `expectStop` records zero spawns; verify: `--self-test` reports it `not ok`.

## 3. The gate

- [x] 3.1 Extend the line 31 import with `configLayers`, `resolveConfigKey` and `REJECT`.  Add an exact-match `self`/`github` normalizer and `resolveGenerator(root)` over `configLayers({ cwd: root, workspaceRoot: root })` with fallback `self`, and export it; verify: `node scripts/ptp-allocate-epic.js --self-test` reports the 2.3 layering case `ok`.
- [x] 3.2 `allocate`: after the root and `openspec/` checks, call `resolveGenerator`.  Under `self`, STOP on `--seed` with the `design.md` message, else return local max + 1 (9999 STOP), `ref: null`, `notice: null`, no git spawn.  Under `github`, run today's path unchanged.  Update the header comment; verify: `node scripts/ptp-allocate-epic.js --self-test` exits 0, cases 2.1, 2.2 and 2.4 `ok`.

## 4. Verification

- [x] 4.1 Run `npx -y openspec validate 0093_01_epic-allocate-generator-gate --strict` and `node scripts/ptp-test.js 0093_01_epic-allocate-generator-gate`; verify: validation passes, every step passes except the pre-existing `prompt-budgets` violations, `git status --porcelain` lists no untracked path but `scripts/ptp-allocate-epic.js`, and `grep -rl "epic-id-generator" scripts` prints only that script.
