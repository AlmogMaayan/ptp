## 1. The rule and its pointers

- [x] 1.1 In `skills/ptp-artifact-contract/SKILL.md` §2, after the `MODIFIED` delta bullet, add one bullet stating the rule of this change's `compact-artifact-contract` requirement, including how a description is measured and its `MODIFIED` clause; verify: `grep -c "500 characters" skills/ptp-artifact-contract/SKILL.md` returns 1.
- [x] 1.2 In `schemas/ptp-compact/schema.yaml`, under the specs instruction's "Format requirements" list, add one line saying a requirement description has a length limit defined in §2 of `skills/ptp-artifact-contract/SKILL.md`, without the number; verify: `grep -c "500" schemas/ptp-compact/schema.yaml` returns 0 and `grep -c "length limit" schemas/ptp-compact/schema.yaml` returns 1.
- [x] 1.3 Copy `schemas/ptp-compact/schema.yaml` over `openspec/schemas/ptp-compact/schema.yaml`; verify: `diff -r schemas/ptp-compact openspec/schemas/ptp-compact` prints nothing and `npx -y openspec schema validate ptp-compact` passes.
- [x] 1.4 In `commands/plan.md` step 3, append to the `specs/<capability>/spec.md` bullet one sentence pointing to the requirement-description length rule in `skills/ptp-artifact-contract/SKILL.md` §2, without the number; verify: `grep -c "length rule" commands/plan.md` returns 1 and `grep -c "500" commands/plan.md` returns 0.

## 2. Release

- [x] 2.1 Set `version` to `0.51.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a `0.51.0` changelog row tagged `(0110_01)` above the `0.50.0` row in `README.md`; verify: `node scripts/check-version-consistency.js` exits 0.
- [x] 2.2 In `README.md`, under the Prerequisites table, add the one version sentence `proposal.md` > What Changes states; verify: `grep -c "22.20.0" README.md` and `grep -c "2.1.1" README.md` each return at least 1.

## 3. Verification

- [x] 3.1 Run `node scripts/ptp-test.js 0110_01_upgrade-openspec-2-compat`; verify: every step passes except `prompt-budgets`, whose violations all name `backlog-add-multiple` or `backlog-draft-to-ready`.
- [x] 3.2 Run `npx -y openspec validate 0110_01_upgrade-openspec-2-compat --strict` and `node scripts/ptp-compact-lint.js --workspace <root> --change 0110_01_upgrade-openspec-2-compat --assume-contract=ptp-compact`; verify: validation passes and the linter reports no budget overrun.
