## 1. Default target

- [x] 1.1 `commands/backlog-draft-to-ready.md` line 10: change "defaulting to `opus.high`" to "defaulting to `sonnet.medium`", nothing else; verify: `grep -c "defaulting to \`sonnet.medium\`" commands/backlog-draft-to-ready.md` prints 1 and `grep -c "opus.high" commands/backlog-draft-to-ready.md` prints 0. [prose-exempt: command read by the outer session and its main run]
- [x] 1.2 `skills/ptp-backlog/SKILL.md` line 18: rewrite the **Model dispatch target** paragraph to name `/ptp:backlog-add`, `/ptp:backlog-add-multiple` and `/ptp:backlog-edit` at `opus.high` and `/ptp:backlog-draft-to-ready` at `sonnet.medium`, each overridable by the `model:` token; verify: `grep -c "backlog-draft-to-ready" skills/ptp-backlog/SKILL.md` prints at least 2. [prose-exempt: skill read by the backlog main run]

## 2. Audit

- [x] 2.1 `skills/ptp-run-at-model/SKILL.md` spawn-site audit table: add a row for the backlog family giving `backlog-add`, `backlog-add-multiple` and `backlog-edit` a judgment-carrying `opus.high` verdict and `backlog-draft-to-ready` a mechanical `sonnet.medium` verdict, citing the mechanical test; verify: `grep -c "backlog-draft-to-ready" skills/ptp-run-at-model/SKILL.md` prints at least 1. [prose-exempt: skill read by run-at-model callers]
- [x] 2.2 Same file, the line starting `**Result: nil.**`: replace it with a result naming `backlog-draft-to-ready` as the one site downgraded, keeping the sentence that the rule's value is the principle; verify: `grep -c "Result: nil" skills/ptp-run-at-model/SKILL.md` prints 0. [prose-exempt: skill read by run-at-model callers]

## 3. Release

- [x] 3.1 `.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`: `0.27.1` to `0.27.2`, nothing else; verify: `node -e` parses both and asserts both equal `0.27.2`.
- [x] 3.2 `README.md`: add a `0.27.2` changelog row above `0.27.1` saying `/ptp:backlog-draft-to-ready` now defaults to `sonnet.medium`, tagged `0095_01`; verify: `grep -c '\*\*0.27.2\*\*' README.md` prints 1.

## 4. Verification

- [x] 4.1 `npx -y openspec validate 0095_01_draft-to-ready-sonnet-default --strict` passes and `node scripts/ptp-test.js 0095_01_draft-to-ready-sonnet-default` fails only on the 8 pre-existing `prompt-budgets` violations.
