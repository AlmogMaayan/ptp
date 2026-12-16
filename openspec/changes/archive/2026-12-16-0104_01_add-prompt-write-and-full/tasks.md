## 1. Command and skill

- [x] 1.1 Create `skills/ptp-prompt-write-and-full/SKILL.md` per `design.md` and the spec: frontmatter `name`, a one-sentence description of 10–25 words; sections Purpose, Inputs, Outer preconditions, Execution contract, Phase A, Handoff gate, Phase B, Terminal report, Hard rules; cite `ptp-prompt-write` and `ptp-full` without restating them; verify: `grep -c` finds `ptp-prompt-write`, `ptp-full`, `brainstorm.md`, `proposal.md`, `unwrapped`.
- [x] 1.2 Create `commands/prompt-write-and-full.md` in the `## Arguments`, `## Owner`, `## Report` shape of `commands/full.md`, with `argument-hint` naming `[change-id | selector] [model:…] [parallel:on|off] [fast:on|off] [scout:on|off] [--workspace <path>]` and the line ``Invoke the `ptp-prompt-write-and-full` skill (`skills/ptp-prompt-write-and-full/SKILL.md`).``; verify: `node scripts/check-learnings-size-line.js` exits 0.
- [x] 1.3 Add the row `` | `commands/prompt-write-and-full.md` | `skills/ptp-prompt-write-and-full/SKILL.md` | `` to the `skills/ptp/SKILL.md` command table, between the `prompt-new` and `prompt-write-to-backlog` rows; verify: `node scripts/check-prompt-budgets.js --list-ordinary` prints that mapping.

## 2. Consumers

- [x] 2.1 Add a `/ptp:prompt-write-and-full` paragraph to `skills/ptp-branch-guard/SKILL.md` after the `backlog-continue-and-deploy` one: the guard it runs is prompt-write's own (it may cut a branch), `ptp-full`'s guard then no-ops, and it is not in the write-capable list; verify: `grep -n "prompt-write-and-full" skills/ptp-branch-guard/SKILL.md` matches.
- [x] 2.2 In `README.md`, add a `/ptp:prompt-write-and-full` row to the Autonomous command table, a quick-reference line under "Whole thing at once", and the command to the `fast:`, `model:` and `codex-model:` (prompt-write half), `parallel:` and `scout:` switch rows; verify: `grep -c "prompt-write-and-full" README.md` returns at least 7.

## 3. Release

- [x] 3.1 Bump `version` to `0.41.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a `**0.41.0**` changelog row above `**0.40.0**` in `README.md` ending `(0104_01)`; verify: `node -e` parses both JSON files and prints `0.41.0` twice, and `grep -n "0.41.0" README.md` matches.

## 4. Verification

- [x] 4.1 Run `node scripts/check-prompt-budgets.js`; verify: it reports exactly the 8 baseline violations, all naming `backlog-add-multiple` or `backlog-draft-to-ready`, and no line names `prompt-write-and-full`.
- [x] 4.2 Run `node scripts/check-learnings-size-line.js`, `node scripts/check-agent-types.js` and `node scripts/ptp-skill-behavior-tests.js`; verify: each exits 0.
- [x] 4.3 Run `git diff --stat -- skills/ptp-prompt-write skills/ptp-full commands/prompt-write.md commands/full.md`; verify: the output is empty.
- [x] 4.4 Run `npx -y openspec validate 0104_01_add-prompt-write-and-full --strict` and `node scripts/ptp-compact-lint.js --workspace <root> --change 0104_01_add-prompt-write-and-full`; verify: validation passes and the linter reports no high finding. `node scripts/sync-openspec-skills.js --check` fails at baseline and is not required.
