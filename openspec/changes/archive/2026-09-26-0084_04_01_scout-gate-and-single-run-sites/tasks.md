Every shape, literal and rule named below is specified in `design.md`. "Harness" means `node scripts/ptp-skill-behavior-tests.js`. "Budgets" means `node scripts/check-prompt-budgets.js`, which already fails on pre-existing backlog-command violations. Its gate is that no violation line names a file this slice touches. "Snapshot" means `<os.tmpdir()>/ptp-0084_04_01/`.

## 1. Resolver (test first)

- [x] 1.1 Create `tests/cli/scout-gate.json` with the twelve cases in `design.md` § Interfaces; verify: the harness reports failures for `scout-gate.json` because the script is absent (RED).
- [x] 1.2 Create `scripts/ptp-resolve-scout-gate.js`; verify:
  - the harness prints `PASS tests/cli/scout-gate.json 12 command cases`;
  - `node scripts/ptp-resolve-scout-gate.js --self-test` exits 0.

## 2. Gate section (test first)

- [x] 2.1 Add the gate assertions and the pressure section to `skills/ptp-run-at-model/behavior-tests.md`; verify: the harness prints `FAIL ptp-run-at-model` lines naming the new assertion ids (RED); record `skills/ptp-run-at-model/SKILL.md`'s sha256 into Snapshot.
- [x] 2.2 Append `## The scout gate` to `skills/ptp-run-at-model/references/scout-prestep.md`. [prose-exempt: agents running ptp-run-at-model] verify: the harness prints `PASS ptp-run-at-model`, and `SKILL.md`'s sha256 still equals the recorded one.

## 3. Sites

- [x] 3.1 Copy `commands/brainstorm.md`, `commands/brainstorm-only.md` and `commands/plan.md` into Snapshot; verify: three files exist there and each is byte-equal to its source.
- [x] 3.2 Add the `commands/brainstorm.md` site line. [prose-exempt: agents running /ptp:brainstorm] verify: `grep -c 'The scout gate'` prints 1, and `grep -c 'runs no scout'` prints 1.
- [x] 3.3 Add the `commands/brainstorm-only.md` site line and its in-place edit. [prose-exempt: agents running /ptp:brainstorm-only] verify: `grep -c 'The scout gate'` prints 1, and `grep -c 'outer-session write precondition'` prints 1.
- [x] 3.4 Add the `commands/plan.md` site line and its two in-place edits. [prose-exempt: agents running /ptp:plan] verify: `grep -c 'runs no scout'` prints 1, `grep -c 'and the scout gate)'` prints 1, and `grep -c 'so only the scout gate also stays outer'` prints 1.
- [x] 3.5 Prove the sites are additions only; verify:
  - `node -e` confirms each Snapshot file's lines (after applying design.md's in-place edits to the copies) are an ordered subsequence of its edited file, with at most two lines added;
  - each file contains `Gate off adds nothing.`;
  - the Budgets output has no line naming these files.

## 4. Config and docs

- [x] 4.1 Edit `skills/ptp-config/SKILL.md` per `design.md` § Config. [prose-exempt: agents running ptp-config] verify:
  - `grep -c 'brainstorm.scout'` prints at least 4;
  - `grep -c '"brainstorm"'` prints at least 1;
  - the Budgets output has no line naming the file.
- [x] 4.2 Add the config row and the switch row to `README.md`. [prose-exempt: README readers] verify: `grep -c 'brainstorm.scout' README.md` prints at least 2, and `grep -c '^| .scout:on. / .scout:off.' README.md` prints 1.

## 5. Release

- [x] 5.1 Apply `design.md` § Release to `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and the `README.md` changelog, naming the token, the key, the resolver and the three sites. [prose-exempt: plugin loader and README readers] verify:
  - `grep -h '"version"' .claude-plugin/*.json` shows one identical version, newer than 0.19.0;
  - `grep -c '0084_04_01' README.md` prints at least 1.

## 6. Verification

- [x] 6.1 Final gate. verify:
  - `node scripts/ptp-test.js 0084_04_01_scout-gate-and-single-run-sites` shows `FAIL` only for `prompt-budgets`, and only on pre-existing lines;
  - `node scripts/ptp-resolve-scout-gate.js --self-test` exits 0;
  - `npx -y openspec validate 0084_04_01_scout-gate-and-single-run-sites --strict` passes;
  - the three dispatch lines, `invoke \`superpowers:brainstorming\` instead` in `brainstorm.md` and `brainstorm-only.md` and `invoke \`superpowers:brainstorming\` here instead` in `plan.md`, each still match exactly one line.
