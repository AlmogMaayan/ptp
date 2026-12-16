## 1. Agent-type check (red first)

- [x] 1.1 Create zero-dependency `scripts/check-agent-types.js` per the ADDED requirement, modeled on `scripts/check-prompt-budgets.js`: rules `step5-type`, `unknown-agent-type`, `no-agent-types`; value pattern ``(subagent_type|agentType)\s*:\s*["'`]?([A-Za-z0-9_:-]+)``; `--root <dir>`; `--self-test` fixtures for all four tree spellings, a skill-name value, a missing step-5 anchor, zero values. verify: `node scripts/check-agent-types.js --self-test` exits 0.
- [x] 1.2 Confirm the live tree is red before any fix. verify: `node scripts/check-agent-types.js` exits 1 with exactly one finding, `step5-type` on `skills/ptp-run-at-model/SKILL.md`.
- [x] 1.3 `scripts/ptp-test.js`: add step `agent-types` running `check-agent-types.js` after `apply-role-tests` and before `compact-lint`; update the header comment, usage line and `--list`. verify: `node scripts/ptp-test.js --list` prints `agent-types` directly before `compact-lint`.

## 2. Spawn pin and prose

- [x] 2.1 `skills/ptp-run-at-model/SKILL.md` step 5 `main == claude`: spawn "via the Agent tool with `subagent_type: general-purpose` and `model` = the resolved model", before "The prompt MUST contain"; add the prose-only rule that no skill name is ever the agent type (no key-and-value example). [prose-exempt: `ptp-run-at-model` callers]; verify: `node scripts/check-agent-types.js` exits 0.
- [x] 2.2 `skills/ptp-deploy/SKILL.md` :139, :176, :183, :206, :301: reword "`ptp-run-at-model` subagent" to "the `ptp-run-at-model` main run" or "the subagent `ptp-run-at-model` spawns", meaning otherwise unchanged. [prose-exempt: `ptp-deploy` runners]; verify: `grep -nE "ptp-run-at-model.? (sub)?agents?\b" skills/ptp-deploy/SKILL.md` returns nothing.
- [x] 2.3 Same rewording in `skills/ptp-backlog-run/SKILL.md` :47, :57, :67 and `skills/ptp-backlog-continue/SKILL.md` :41, keeping the :67 diagram aligned. [prose-exempt: backlog runners]; verify: `grep -rnE "ptp-run-at-model.? (sub)?agents?\b" skills commands workflows agents` returns nothing.

## 3. Release

- [x] 3.1 `README.md`: add a `0.22.1` changelog row above `0.22.0` (agent-type pin fixing the "Agent type 'ptp:ptp-run-at-model' not found" spawn failure, plus the new check, tagged `0087_01`); name the agent-type check in the `node scripts/ptp-test.js` paragraph. [prose-exempt: README readers]; verify: `grep -c '\*\*0.22.1\*\*' README.md` prints 1 and `grep -n "agent-type" README.md` hits the suite paragraph.
- [x] 3.2 `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: `0.22.0` → `0.22.1`. [prose-exempt: plugin loader]; verify: `node -e` parses both files and asserts `.version` and `.plugins[0].version` equal `0.22.1`.

## 4. Verification

- [x] 4.1 Check the pre-fix tree, in Git Bash: `T=$(mktemp -d); git archive c52ce9b skills agents commands workflows | tar -x -C "$T"; node scripts/check-agent-types.js --root "$T"; rc=$?; rm -rf "$T"; exit $rc`. verify: exit 1 with a `step5-type` finding on `skills/ptp-run-at-model/SKILL.md`.
- [x] 4.2 Verifies all files above: `node scripts/ptp-test.js 0087_01_run-at-model-agent-type-not-found` passes every step except `prompt-budgets`, whose `node scripts/check-prompt-budgets.js` output stays the 8 pre-existing `backlog-add-multiple` / `backlog-draft-to-ready` violations; `npx -y openspec validate 0087_01_run-at-model-agent-type-not-found --strict` passes.
