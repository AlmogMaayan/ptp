# Tasks — 0076_01_codex-command-tier-config

- [x] 1.1 In `skills/ptp-codex-mode/SKILL.md`, after the `codex.reasoningEffort` block (~line 89), add a resolution section for the four tier keys `codex.mechanical.model`, `codex.mechanical.reasoningEffort`, `codex.judgment.model`, `codex.judgment.reasoningEffort`; verify: `grep -c 'codex.mechanical.model' skills/ptp-codex-mode/SKILL.md` returns ≥ 1 and all four key names are present.

- [x] 1.2 In that section, state the forgiving-reader posture verbatim to the flat pair (model = non-empty string else unset; reasoningEffort ∈ `minimal|low|medium|high` else unset; missing/typo leaves prior value; never throw/STOP; four keys independent); verify: `grep -Eic 'never (throw|stop)|leave the prior value' skills/ptp-codex-mode/SKILL.md` returns ≥ 1.

- [x] 1.3 In that section, state the keys are resolve-only in this slice and name `0076_02_run-at-model-codex-tier-consume` as the first consumer; verify: `grep -c '0076_02' skills/ptp-codex-mode/SKILL.md` returns ≥ 1.

- [x] 2.1 In `README.md`, add `mechanical` and `judgment` sub-objects to the `codex` block in the JSON schema example (~line 53); verify: `grep -c 'mechanical' README.md` returns ≥ 1 and `grep -c 'judgment' README.md` returns ≥ 1.

- [x] 2.2 In `README.md`'s key-reference table (~line 73), add four rows for the tier keys with values (string / `minimal|low|medium|high`), default unset, and an Effect note that they are resolved but not yet consumed until `0076_02`; verify: `grep -c 'codex.judgment.reasoningEffort' README.md` returns ≥ 1.

- [x] 2.3 In `README.md`'s Changelog, add a `**0.14.0**` row summarizing the four resolve-only tier keys; verify: `grep -c '0.14.0' README.md` returns ≥ 1.

- [x] 3.1 Set `version` to `0.14.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (the top-level and the `plugins[0]` entry); verify: `node -e "process.exit(require('./.claude-plugin/plugin.json').version==='0.14.0'&&require('./.claude-plugin/marketplace.json').plugins[0].version==='0.14.0'?0:1)"` exits 0.

- [x] 4.1 Run `npx -y openspec validate 0076_01_codex-command-tier-config --strict`; verify: it reports the change valid (exit 0).

- [x] 4.2 Run `node scripts/ptp-test.js 0076_01_codex-command-tier-config`; verify: every step reports PASS (or SKIP) and the process exits 0 (prompt-budgets, openspec-skill-sync, and compact-lint included).
