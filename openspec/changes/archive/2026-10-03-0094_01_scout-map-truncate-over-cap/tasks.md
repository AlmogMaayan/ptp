## 1. Failing CLI cases first

- [x] 1.1 `tests/cli/scout-map-check.json`: flip `sixty-one-lines` to exit 0 with `ok` true, `lines` 60, `truncated` 1; flip `over-word-ceiling` to exit 0 with `lines` 26, `words` 884, `truncated` 4; add `truncated` 0 to `cap-after-strip`; verify: `node scripts/ptp-skill-behavior-tests.js` fails exactly these three cases.
- [x] 1.2 Same file: add `lone-line-over-word-ceiling` (one cited line of 901+ words: exit 1, `problems` `["too-many-words"]`) and `truncated-tail-conclusion-forgiven` (60 clean cited lines then `- entry: we should x — src/a.js:61`: exit 0, `truncated` 1, `problems` `[]`); verify: the runner fails exactly the new cases' expectations the current script misses.

## 2. Map check

- [x] 2.1 `scripts/ptp-scout-map-check.js` (brainstorm-scout): implement design.md's strip, truncate, judge order and rewrite rule; delete `too-many-lines`; print `truncated`; update the header comment; verify: `node scripts/ptp-skill-behavior-tests.js` passes `tests/cli/scout-map-check.json` cases `sixty-one-lines`, `over-word-ceiling`, `cap-after-strip`, `lone-line-over-word-ceiling` and `truncated-tail-conclusion-forgiven`.
- [x] 2.2 Assert the rewrite with a `node -e` script copying maps under `os.tmpdir()`: a 61-line map then holds exactly its first 60 lines plus LF; a lone over-long-line map is byte-unchanged; a within-cap clean map is byte-unchanged; verify: the script exits 0.

## 3. Pre-step, agent and behavior tests

- [x] 3.1 `skills/ptp-run-at-model/references/scout-prestep.md` (run-at-model): line 14's carve-out reads "passed after stripping uncited lines or truncating tail lines"; step 4 says the check also truncates; step 5 adds `scout map truncated: <n> lines` when n > 0. [prose-exempt: scout pre-step runs]; verify: `grep -c "scout map truncated: <n> lines"` prints 1.
- [x] 3.2 `agents/ptp-brainstorm-scout.md` (brainstorm-scout) `## Return`: make "At most 60 lines and 900 words" a hard rule; count before returning; if over 60, drop the least-connected lines. [prose-exempt: scout spawns]; verify: `node scripts/check-prompt-budgets.js` lists only the 8 pre-existing `commands/backlog-*` violations.
- [x] 3.3 `skills/ptp-run-at-model/behavior-tests.md`: add assertion `req-truncate` requiring `scout map truncated` in `references/scout-prestep.md`; rewrite pressure test "an over-cap map is handed down" as "a failed map is handed down" around a `conclusion` failure; add pressure test "a truncated map is discarded" mirroring the stripped one; verify: `node scripts/ptp-skill-behavior-tests.js` passes.

## 4. Release

- [x] 4.1 `.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`: `0.27.0` → `0.27.1`, nothing else; verify: `node -e` parses both and asserts both equal `0.27.1`.
- [x] 4.2 `README.md`: add a `0.27.1` changelog row above `0.27.0` saying the scout map check truncates an over-cap map to 60 lines and 900 words instead of failing it, and the pre-step prints `scout map truncated: <n> lines`, tagged `0094_01`; verify: `grep -c '\*\*0.27.1\*\*' README.md` prints 1.

## 5. Verification

- [x] 5.1 `npx -y openspec validate 0094_01_scout-map-truncate-over-cap --strict` passes; `node scripts/ptp-test.js` passes except the 8 pre-existing `prompt-budgets` violations; `grep -rn "too-many-lines" scripts tests skills agents` prints nothing.
