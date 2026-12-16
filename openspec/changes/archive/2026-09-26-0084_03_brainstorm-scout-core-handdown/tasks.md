Every shape, literal and rule named below is specified in `design.md`. "Harness" means `node scripts/ptp-skill-behavior-tests.js`. "Budgets" means `node scripts/check-prompt-budgets.js`, which already fails on 8 backlog-command violations, so its gate is that no violation line names a file this slice touches.

## 1. Map check (test first)

- [x] 1.1 Create `tests/cli/scout-map-check.json` with the twelve cases in `design.md` § Interfaces; verify: the harness reports failures for `scout-map-check.json` because the script is absent (RED).
- [x] 1.2 Create `scripts/ptp-scout-map-check.js`; verify: the harness prints `PASS tests/cli/scout-map-check.json 12 command cases`.

## 2. Scout agent

- [x] 2.1 Add `'agents/ptp-brainstorm-scout.md': ['Inputs', 'Task', 'Return']` to `AGENT_SECTIONS` in `scripts/check-prompt-budgets.js`; verify: `node scripts/check-prompt-budgets.js --self-test` exits 0, its `agent-shape` cases included; task 2.2's Budgets run exercises the entry.
- [x] 2.2 Create `agents/ptp-brainstorm-scout.md` per `design.md`. [prose-exempt: the spawned scout agent] verify:
  - the Budgets output has no line naming the file;
  - `grep -c '^tools: Read, Glob, Grep$'` prints 1;
  - `grep -ciE 'Nothing beyond the named files|blast radius stops growing|where to look first'` prints at least 3.

## 3. Harness reference assertions

- [x] 3.1 Add the optional `file` field to `evaluateFixture` in `scripts/ptp-skill-behavior-tests.js`. verify:
  - the harness still prints PASS for every existing fixture;
  - a scratch skills root under the OS temp directory, holding `demo/SKILL.md` and a `demo/behavior-tests.md` whose one assertion is `escape` with `"file": "../x.md"`, prints `FAIL demo escape`.

## 4. Hand-down (test first)

- [x] 4.1 Create `skills/ptp-run-at-model/behavior-tests.md` per `design.md` § Interfaces; verify: the harness prints `FAIL ptp-run-at-model` lines for the pointer and reference assertions (RED), and no `fixture` or `structure` line.
- [x] 4.2 Create `skills/ptp-run-at-model/references/scout-prestep.md` and add the one pointer bullet to `SKILL.md`. [prose-exempt: agents running ptp-run-at-model] verify:
  - the harness prints `PASS ptp-run-at-model`;
  - `git diff HEAD -- skills/ptp-run-at-model/SKILL.md | grep -c '^-[^-]'` prints 0.
- [x] 4.3 Prove the word budget; verify:
  - the Budgets output has no `skills/ptp-run-at-model/SKILL.md` line;
  - the body word count, measured as `check-prompt-budgets.js` measures it (the file after its frontmatter, split on whitespace) through a `node -e` one-liner, prints at most 9980.

## 5. Config and telemetry

- [x] 5.1 Edit `skills/ptp-config/SKILL.md`: the registry entry, the count, the menu, the parent-shape and string-kind bullets, and the selection statement. [prose-exempt: agents running ptp-config] verify:
  - `grep -c 'models.brainstorm-scout'` prints at least 4;
  - `grep -c 'codex.brainstorm-scout'` prints 0.
- [x] 5.2 Add the `models.brainstorm-scout` row to the config table in `README.md`, after `models.apply-review`. [prose-exempt: README readers] verify: `grep -c '^| .models.brainstorm-scout. | model token | .sonnet.medium.' README.md` prints 1.
- [x] 5.3 Add the §3.3 row and the two §3.4 rows to `skills/ptp-telemetry/references/3-the-ledger-record.md`. [prose-exempt: agents writing ptp telemetry] verify: `grep -c 'brainstorm scout'` on that file prints at least 3.

## 6. Release

- [x] 6.1 Apply `design.md` § Release to `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and the `README.md` changelog, naming the agent, the check, part (i), the harness field, `models.brainstorm-scout` and the telemetry rows. [prose-exempt: plugin loader and README readers] verify:
  - `grep -h '"version"' .claude-plugin/*.json` shows one identical version, newer than 0.19.0;
  - `grep -c '0084_03' README.md` prints at least 1.

## 7. Verification

- [x] 7.1 Final gate. verify:
  - `node scripts/ptp-test.js 0084_03_brainstorm-scout-core-handdown` shows `FAIL` only for `prompt-budgets`, and the Budgets output has no line naming a file this slice touches;
  - `node scripts/ptp-single-pass-role-tests.js` exits 0;
  - `npx -y openspec validate 0084_03_brainstorm-scout-core-handdown --strict` passes;
  - `grep -rln 'ptp-brainstorm-scout' commands` prints nothing.
