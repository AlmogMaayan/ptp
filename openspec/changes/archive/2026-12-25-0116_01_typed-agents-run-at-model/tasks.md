`CHECK` is `scripts/check-agent-types.js`.  `BUDGETS` is `scripts/check-prompt-budgets.js`.  `ROLE` is `scripts/ptp-apply-role-tests.js`.  `SKILL` is `skills/ptp-run-at-model/SKILL.md`.

The spec delta holds the table and the rules.  `design.md` holds the exact texts and formats.

On the real tree, `CHECK` fails from task 1.1 until task 3.1.

## 1. Checks first

- [x] 1.1 In `CHECK`, make rule `step5-type` need the design's phrase and reject a `subagent_type:` pair in the region.  Give `GOOD_STEP5` the five-row table and `goodFiles()` the matching agent files; verify: `node CHECK --self-test` passes with new cases `step 5 names a fixed type` and `step 5 phrase missing`.
- [x] 1.2 In `CHECK`, add rule `agent-table` for the table itself; verify: `node CHECK --self-test` passes with new cases `table row missing`, `sixth table row`, `default mark on another row` and `general-purpose outside the analyze row`.
- [x] 1.3 In rule `agent-table`, compare each `ptp:` row with its agent file by `name` and tools; verify: `node CHECK --self-test` passes with new cases `agent file missing`, `agent name differs`, `agent tools differ` and `tool order ignored`.
- [x] 1.4 In `CHECK`, add rule `agent-tools` for every `agents/*.md`, give the `ptp-apply.md` fixture a `tools:` line, and make the header comment describe all rules; verify: `node CHECK --self-test` passes with new cases `clean tree, no agent-tools` and `agent file without tools`.
- [x] 1.5 In `BUDGETS`, add the four new agent files to `AGENT_SECTIONS` with `Inputs`, `Task`, `Return`; verify: `node BUDGETS --self-test` passes with new case `main-run agent file with a fourth section`.
- [x] 1.6 In `ROLE`, add `requires` assertions for the design's fixed texts: the part (b) words in `SKILL`, and the missing-tool words in each new agent file; verify: `node ROLE` fails on exactly these five.

## 2. Agent files

- [x] 2.1 Create `agents/ptp-work-run.md` and `agents/ptp-review-run.md` per `design.md` § Agent files, with the tools of their table rows; verify: `node BUDGETS` exits 0, and `node ROLE` names neither file. [prose-exempt: work and review main runs]
- [x] 2.2 Create `agents/ptp-archive-run.md` and `agents/ptp-restate-run.md` the same way; verify: `node BUDGETS` exits 0, and `node ROLE` names neither file. [prose-exempt: archive and restatement main runs]

## 3. The skill

- [x] 3.1 In step 5 of `SKILL`, replace the fixed agent type with the design's phrase, the table and the run notes.  Add that the work picks the row, that no caller passes a type, and that a rejected type is relayed as `refused` with no retry; verify: `node CHECK` exits 0. [prose-exempt: the outer session that spawns]
- [x] 3.2 In step 5 part (b) of `SKILL`, add the file-path rule for a type without the `Skill` tool, with the design's plugin folder and file list; verify: `node ROLE` and `node BUDGETS` exit 0. [prose-exempt: the outer session that spawns]

## 4. Release

- [x] 4.1 Set version 0.62.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.  Add a top `README.md` changelog row tagged `(0116_01)` that names the four types, the tools they lack and the `/ptp:analyze` exception; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 5. Verification

- [x] 5.1 Unpack `git archive 051300b skills agents commands workflows` into a temporary folder and run `node CHECK --root <folder>`; verify: it exits 1 with `step5-type` and `agent-table` findings.  Then delete the folder.
- [x] 5.2 Verify: `node scripts/ptp-test.js 0116_01_typed-agents-run-at-model` exits 0, `npx -y openspec validate 0116_01_typed-agents-run-at-model --strict` passes, and `git diff --stat 051300b -- commands workflows skills` lists only `SKILL`.
