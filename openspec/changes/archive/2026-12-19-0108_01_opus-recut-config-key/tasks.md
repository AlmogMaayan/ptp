## 1. Failing checks first

- [x] 1.1 In `scripts/ptp-apply-role-tests.js`, add entries: `requires` `plan\\.recutOpusSlices` in `skills/ptp-full/SKILL.md`, `skills/ptp-full/references/opus-recut.md` and `skills/ptp-config/SKILL.md`; `requires` `disabled by config \\(plan\\.recutOpusSlices is false\\)` in both ptp-full files; `forbids` `reads no configuration key` in `opus-recut.md`; `forbids` `always on, optional` in ptp-full `SKILL.md`; verify: `node scripts/ptp-apply-role-tests.js` fails on exactly these entries.

## 2. ptp-full gate

- [x] 2.1 In `skills/ptp-full/SKILL.md` *Precondition*, after the `review.autoRecutOnBudgetExceeded` paragraph, add a short paragraph: resolve `plan.recutOpusSlices` the same way (default `false`, never STOPs) to gate only the opus pass (`references/opus-recut.md`).  Name it in outer-session order item (2); verify: `grep -c "plan.recutOpusSlices" skills/ptp-full/SKILL.md` returns at least 2.
- [x] 2.2 In the same file, make the step-1 sentence and the opus hard rule run the pass only when the key is `true`, and retitle the *Opus trigger* bullet "keyed by `plan.recutOpusSlices`, default off", dropping "reads no configuration key"; verify: `grep -c "It reads no key" skills/ptp-full/SKILL.md` returns 0.
- [x] 2.3 In the *Opus re-cut* report bullet, add: when the key resolved `false`, the section is the line `Opus re-cut: disabled by config (plan.recutOpusSlices is false)` alone; verify: `grep -c` of that line in `skills/ptp-full/SKILL.md` returns 1.
- [x] 2.4 In `skills/ptp-full/references/opus-recut.md`, make item 1 run the pass only when the key resolved `true` and read no other key.  Add a `## Disabled` section: no walk, listing, call or record, `opusGrowth` stays 0, ratings kept, 2.3's report line verbatim, an older record left as is; verify: `grep -c "^## Disabled"` returns 1.

## 3. /ptp:config entry

- [x] 3.1 In `skills/ptp-config/SKILL.md`, add registry entry `plan.recutOpusSlices` (label "Re-cut opus-rated slices when planning", jsonPath `["plan", "recutOpusSlices"]`, `boolean`, default `false`) after `review.autoRecutOnBudgetExceeded`, say "thirty-five entries", insert menu line 7 and renumber the rest to 35; verify: a `node -e` check finds menu numbers 1–35 in order.
- [x] 3.2 Add a step-3 STOP bullet for a non-object `plan`, add `plan` to the absent-parents list, and add "for `plan.recutOpusSlices`: create `plan` as `{}`" to step 5; verify: `grep -c '"plan"' skills/ptp-config/SKILL.md` returns at least 2.
- [x] 3.3 After the existing boolean subsection, add `#### kind = \`boolean\` (e.g. \`plan.recutOpusSlices\`)`: options `on (true)` and `off (false)` (default), JSON boolean only, and the selection note that it gates only the opus re-cut pass, not the `NEEDS SPLIT` or budget re-cuts; verify: `grep -c "kind = \`boolean\`"` returns 2.
- [x] 3.4 Add three error-table rows (`plan` non-object STOPs, `plan` absent is created, no selection outside the two options) and the Never rule against a non-boolean `plan.recutOpusSlices`; verify: `grep -c "plan.recutOpusSlices" skills/ptp-config/SKILL.md` returns at least 7.

## 4. README and release

- [x] 4.1 In `README.md`, add the `plan.recutOpusSlices` Key reference row after the `review.autoRecutOnBudgetExceeded` row, and in the `/ptp:full` and `/ptp:full-plan` rows make the opus re-cut clause start "when `plan.recutOpusSlices` is `true` (off by default)"; verify: `grep -c "plan.recutOpusSlices" README.md` returns at least 3.
- [x] 4.2 Set `version` to `0.49.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a `0.49.0` changelog row tagged `(0108_01)` above the `0.48.0` row; verify: `node -e` prints `0.49.0` from both files, and the first `grep -n '^| \*\*[0-9]' README.md` line carries it.

## 5. Verification

- [x] 5.1 Run `node scripts/ptp-test.js 0108_01_opus-recut-config-key`; verify: every step passes, `apply-role-tests` included, except `prompt-budgets`, whose violations all name `backlog-add-multiple` or `backlog-draft-to-ready`.
- [x] 5.2 Run `npx -y openspec validate 0108_01_opus-recut-config-key --strict` and `node scripts/ptp-compact-lint.js --workspace <root> --change 0108_01_opus-recut-config-key --assume-contract=ptp-compact`; verify: validation passes and the linter reports no budget overrun.
