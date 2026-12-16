## 1. Failing tests first

- [x] 1.1 `skills/ptp-run-at-model/behavior-tests.md`: add `requires` for the superpowers directive (a `[^\n]*` pattern from the `tdd-plugin=superpowers` marker to `Do NOT invoke .superpowers.brainstorming.`), the six-name list, `brainstorm → none` and `plan → .writing-plans.;`, plus `forbids` `seven .ptp-\*. replacement`; verify: `node scripts/ptp-skill-behavior-tests.js` reports `FAIL ptp-run-at-model` for the new ids.
- [x] 1.2 `skills/ptp-brainstorm-full/behavior-tests.md`: rewrite `scout-req-15` to require `2\. Invoke the .ptp-brainstorming. skill in autonomous mode`; add `forbids` `superpowers.brainstorming` and `forbids` `superpowers-output-override`; verify: the runner reports `FAIL ptp-brainstorm-full` for those ids.
- [x] 1.3 `scripts/ptp-apply-role-tests.js`: add case `superpowers directive matches ptp-run-at-model`, which unescapes the superpowers string in `workflows/ptp-full-apply.js` and asserts it occurs twice verbatim in `skills/ptp-run-at-model/SKILL.md`, with no `superpowers:` literal in the new code; verify: `node scripts/ptp-apply-role-tests.js` fails that case.

## 2. Directive and closure map

- [x] 2.1 `skills/ptp-run-at-model/SKILL.md`: replace both `tdd-plugin=superpowers` directive copies (part (h), `main=codex` list) with the run-at-model delta's exact text; set the closure scope's brainstorm entry to `none`, noting its `ptp-brainstorming` closure is delivered instead, and plan's to `writing-plans` alone. [prose-exempt: run-at-model main runs]; verify: 1.1 passes and `node scripts/ptp-superpowers-invocation-gate.js` exits 0.
- [x] 2.2 `workflows/ptp-full-apply.js` `tddPluginDirective`: set the superpowers string to that text byte-for-byte, apostrophes escaped; leave the `ptp` variant; verify: `node scripts/ptp-apply-role-tests.js` passes case `superpowers directive matches ptp-run-at-model`.

## 3. Brainstorm call sites

- [x] 3.1 `commands/brainstorm.md`, `commands/brainstorm-only.md`, `commands/brainstorm-full.md`: delete every `superpowers:brainstorming` swap clause and the brainstorm `superpowers-output-override` paragraph. [prose-exempt: brainstorm-command subagents]; verify: `grep -cE "superpowers:brainstorming|superpowers-output-override"` prints 0 for each file.
- [x] 3.2 `commands/plan.md`: delete the step-list bullet, the step 2(a) swap sentence and override bullet, and the hard-rule clause; reduce the lines 59–60 sentence to its one-line writing-plans half with the marker. `commands/plan-multiple.md`: delete both swap clauses and the override paragraph. [prose-exempt: plan subagents]; verify: `superpowers:brainstorming` counts 0 in both; `superpowers-output-override` counts 1 and 0.
- [x] 3.3 `skills/ptp-brainstorm-full/SKILL.md`: delete the Phase A item 2 and no-nesting swap clauses and the Phase A override paragraph. [prose-exempt: brainstorm-full runs]; verify: `node scripts/ptp-skill-behavior-tests.js` passes 1.2's ids.
- [x] 3.4 `skills/ptp-skill-contract/SKILL.md` *Supported environment* `superpowers` bullet: add that brainstorming stays with `ptp-brainstorming` and that the presence hard stop covers every wrapped command, `brainstorm*` included. [prose-exempt: skill authors]; verify: that section contains `ptp-brainstorming` and `grep -c seven` still prints 4.

## 4. Docs and release

- [x] 4.1 `README.md`: word the migration note and `tdd-plugin` row per the plugin-docs delta; add the delta's `0.24.0` changelog row. [prose-exempt: README readers]; verify: the `**Migration note` line and `| \`tdd-plugin\` |` row each contain `ptp-brainstorming` and no `superpowers:brainstorming`, and `grep -c '\*\*0.24.0\*\*' README.md` prints 1.
- [x] 4.2 `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: `0.23.0` → `0.24.0`, nothing else. [prose-exempt: plugin loader]; verify: `node -e` parses both and asserts `.version` and `.plugins[0].version` equal `0.24.0`.

## 5. Verification

- [x] 5.1 Verifies all files above: `grep -rn "superpowers:brainstorming" commands skills workflows` lists only the two `ptp-run-at-model` directive lines and `workflows/ptp-full-apply.js`; `node scripts/ptp-test.js 0089_01_brainstorm-always-ptp-brainstorming` passes except the 8 pre-existing `prompt-budgets` violations.
- [x] 5.2 Verifies all files above: `node scripts/ptp-superpowers-invocation-gate.js`, `node scripts/ptp-superpowers-invocation-gate.test.js`, `node scripts/check-agent-types.js` exit 0, and `npx -y openspec validate 0089_01_brainstorm-always-ptp-brainstorming --strict` passes.
