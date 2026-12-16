# Tasks — 0067_01_apply-stage-codex-role

> Executable scripts get a real RED→GREEN (a fixture / test run that fails before the file exists and
> passes after); the `agents/ptp-apply.md` prose branch is driven RED→GREEN by
> `scripts/ptp-apply-role-tests.js` reading the real file.

## 1. Derived roles resolver and its coverage

- [x] 1.1 Add `tests/cli/roles-resolver.json` (script `scripts/ptp-resolve-roles.js`, case
      `project-config-codex-wins`: a tree with `.git`, `openspec`, and a project
      `.claude/ptp/config.json` setting `roles.main=codex`, expecting stdout `{ "main": "codex",
      "reviewer": "claude" }`) **before** the script exists. verify (RED):
      `node scripts/ptp-skill-behavior-tests.js` exits non-zero on the missing script.
- [x] 1.2 Add `scripts/ptp-resolve-roles.js` — a derived surface of `ptp-agent-roles` per `design.md`,
      reusing `configLayers`/`resolveConfigKey`, printing `{ main, reviewer }` JSON, with a
      `--self-test` covering layered precedence, `PTP_MAIN_AGENT`, and out-of-enum → `claude`.
      verify (GREEN): `node scripts/ptp-resolve-roles.js --self-test` exits 0 and
      `node scripts/ptp-skill-behavior-tests.js` passes `project-config-codex-wins`.

## 2. Role-aware workflow apply agent

- [x] 2.1 Add `scripts/ptp-apply-role-tests.js` (authored **before** the agent edit) asserting, over the
      real repo files, the `agents/ptp-apply.md` role branch per `design.md` (`ptp-agent-roles`
      resolution, byte-identical `claude` path, `main=codex` write-capable `codex exec` branch,
      missing-`codex` → `blocked`, self-contained `$WORK_PROMPT`) and that `workflows/ptp-full-apply.js`
      reads no role config yet defines `APPLY_SCHEMA`. verify (RED):
      `node scripts/ptp-apply-role-tests.js` exits non-zero.
- [x] 2.2 Edit `agents/ptp-apply.md` (only `## Inputs`/`## Task`/`## Return`): add `ptp-agent-roles`
      role resolution and a *codex direction* branch per `design.md`. verify (GREEN):
      `node scripts/ptp-apply-role-tests.js` exits 0 and `node scripts/check-prompt-budgets.js` passes.
      [prose-exempt: the spawned `ptp-apply` workflow agent]

## 3. Dogfood wiring

- [x] 3.1 Edit `scripts/ptp-test.js` to add two steps — `node scripts/ptp-resolve-roles.js --self-test`
      and `node scripts/ptp-apply-role-tests.js` — before the `compact-lint` step, and add both names to
      `--help`/`--list`. verify: `node scripts/ptp-test.js --list` prints both new step names and
      `node scripts/ptp-test.js --help` exits 0.

## 4. Whole-slice verification

- [x] 4.1 `npx -y openspec validate 0067_01_apply-stage-codex-role --strict` passes and
      `node scripts/ptp-test.js 0067_01_apply-stage-codex-role` exits 0 with one line per step.
