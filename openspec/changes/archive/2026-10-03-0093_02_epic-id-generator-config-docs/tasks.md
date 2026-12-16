## 1. Selector §4 (change-selector)

- [x] 1.1 `skills/ptp-change-selector/SKILL.md:172`: §4 owns `epic-id-generator` (`self` default, `github`, exact match, invalid layer skipped); the script resolves it, so producers run one command under either value; the "folds … falls back to it" clause and the exit-0 stderr notice become `github`-only. [prose-exempt: §4 producers]; verify: `grep -c "epic-id-generator"` ≥ 2 and `grep -c "ptp-allocate-epic.js --workspace"` ≥ 1.
- [x] 1.2 Same file, lines 189, 192, 194: remote uniqueness, the claim push and `--seed` apply only under `github`; under `self` the local scan decides, clones may share a number, no remote is touched, `--seed` is refused. [prose-exempt: §4 producers]; verify: the lines `grep` finds for `worktrees and clones`, `one push outside` and `-- "--seed"` each contain `github`.

## 2. Carve-outs and owner row (change-selector, config)

- [x] 2.1 `skills/ptp-deploy/SKILL.md:21`: the §4 epic claim is the one other push only under `epic-id-generator: github`. [prose-exempt: deploy readers]; verify: the `grep "§4 epic claim"` line contains `github`.
- [x] 2.2 `skills/ptp-backlog-run/SKILL.md:631` and `:871`: except the §4 epic claim only under `github`. [prose-exempt: backlog-run readers]; verify: `grep "epic claim"` returns 2 lines, each containing `github`.
- [x] 2.3 `skills/ptp-workspace/SKILL.md:407-411`: add "`epic-id-generator` with `ptp-change-selector`" to the owner list. [prose-exempt: config readers]; verify: `grep -c "epic-id-generator\` with \`ptp-change-selector"` prints 1.

## 3. Config editor (config)

- [x] 3.1 `skills/ptp-config/SKILL.md`: append registry entry 33 after `brainstorm.scout`, shaped like `tdd-plugin` (`:200-210`), label "Epic id generator", values `self` (default, local scan) and `github` (git-remote claim); "thirty-two entries" becomes "thirty-three entries". [prose-exempt: config editor]; verify: `grep -c '"epic-id-generator"'` ≥ 1, `grep -c "thirty-three entries"` prints 1.
- [x] 3.2 Same file: Step 2 menu item `33. **Epic id generator** (\`epic-id-generator\`)`; a `#### kind = \`enum\` (e.g. \`epic-id-generator\`)` subsection after `tdd-plugin`'s, saying the epic allocator reads the key and what each value does. [prose-exempt: config editor]; verify: `grep -c "33. \*\*Epic id generator"` and `grep -c "(e.g. \`epic-id-generator\`)"` each print 1.
- [x] 3.3 Same file: Step 5's top-level clause (`:853-855`) names `epic-id-generator` beside `tdd` and `tdd-plugin`; add an error-table row and a "Never write an out-of-enum value for `epic-id-generator`" hard rule. [prose-exempt: config editor]; verify: `grep -c "epic-id-generator"` ≥ 7.

## 4. README and release (plugin-docs)

- [x] 4.1 `README.md`: add an `epic-id-generator` Key reference row after `brainstorm.scout` (`self` | `github`, default `self`; a clone whose layers lack `github` allocates under `self`); make line 297's epic-claim exception `github`-only. [prose-exempt: README readers]; verify: `grep -c "^| \`epic-id-generator\`"` prints 1 and the `grep "epic claim"` line contains `github`.
- [x] 4.2 Lockstep bump: `.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` `0.26.0` → `0.27.0`; add a `0.27.0` changelog row above `0.26.0`, tagged `0093_01–0093_02`. [prose-exempt: release readers]; verify: `node -e` asserts both equal `0.27.0`; `grep -c '\*\*0.27.0\*\*'` prints 1; `grep -cF '| **0.26.0** | Epic numbers are now claimed on the git remote (a non-branch'` prints 1.

## 5. Verification

- [x] 5.1 Verifies the files above: `npx -y openspec validate 0093_02_epic-id-generator-config-docs --strict` passes; `node scripts/ptp-test.js 0093_02_epic-id-generator-config-docs` passes except the 8 pre-existing `commands/backlog-*` `prompt-budgets` violations; `grep -rn "epic claim\|one push outside" skills README.md` shows every hit naming `github`.
