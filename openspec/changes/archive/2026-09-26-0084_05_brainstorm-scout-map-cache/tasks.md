Every shape, literal and rule named below is specified in `design.md`. Tasks 2.x assume 0084_03 and 0084_04_01 are applied.

- "Harness" means `node scripts/ptp-skill-behavior-tests.js`.
- "Budgets" means `node scripts/check-prompt-budgets.js`. It already reports 8 backlog-command violations, so its gate is that no violation line names a file this slice touches.

## 1. Cache script (test first)

- [x] 1.1 Create `tests/cli/scout-map-cache.json` with the ten cases in `design.md` § Interfaces, computing every `H(x)` with `node -e`. verify: the Harness prints `FAIL tests/cli/scout-map-cache.json` lines because the script is absent (RED).
- [x] 1.2 Create `scripts/ptp-scout-map-cache.js` (`lookup` and `store`). verify: the Harness prints `PASS tests/cli/scout-map-cache.json 10 command cases`, which covers `lookup-hit`, `lookup-invalidated-hash` and `store-rerun-diff`.

## 2. Pre-step wiring (test first)

- [x] 2.1 Add the `design.md` § Interfaces assertions and the two pressure sections to `skills/ptp-run-at-model/behavior-tests.md`. verify: the Harness prints `FAIL ptp-run-at-model` lines for the new assertions (RED), and no `fixture` or `structure` line.
- [x] 2.2 Create `skills/ptp-run-at-model/references/scout-map-cache.md` per `design.md` § Decisions, and insert the pointer line into `references/scout-prestep.md`. [prose-exempt: outer sessions running the scout pre-step] verify:
  - the Harness prints `PASS ptp-run-at-model`;
  - a `node -e` word count of `skills/ptp-run-at-model/SKILL.md` after its frontmatter, split on whitespace, equals the count taken before this task;
  - Budgets prints no `ptp-run-at-model` line.
- [x] 2.3 Add the optional prior-map bullet to `## Inputs` in `agents/ptp-brainstorm-scout.md`. [prose-exempt: the spawned scout agent] verify:
  - `grep -ciE 'prior map.*(re-verif|index)' agents/ptp-brainstorm-scout.md` prints at least 1;
  - Budgets prints no `ptp-brainstorm-scout` line.

## 3. Release

- [x] 3.1 Apply `design.md` § Release to `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and the `README.md` changelog. Name the scout map cache, `openspec/scout-cache/`, hash invalidation and the re-verify rule. [prose-exempt: plugin loader and README readers] verify:
  - `grep -h '"version"' .claude-plugin/*.json` shows one identical version, newer than 0.19.0;
  - `grep -c '0084_05' README.md` prints at least 1.

## 4. Verification

- [x] 4.1 Final gate. verify:
  - `node scripts/ptp-test.js 0084_05_brainstorm-scout-map-cache` shows `FAIL` only for `prompt-budgets`, and the Budgets output has no line naming a file this slice touches;
  - `node scripts/ptp-single-pass-role-tests.js` exits 0;
  - `npx -y openspec validate 0084_05_brainstorm-scout-map-cache --strict` passes;
  - `grep -rln 'scout-map-cache' commands` prints nothing.
