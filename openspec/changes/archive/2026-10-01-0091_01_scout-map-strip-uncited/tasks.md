## 1. Failing CLI cases first

- [x] 1.1 `tests/cli/scout-map-check.json`: replace case `uncited-line` with `uncited-stripped` (cited + uncited line: exit 0, `lines` 1, `stripped` 1), `all-uncited` (two uncited lines: exit 1, `problems` `["no-cited-lines"]`) and `cited-conclusion-with-uncited` (exit 1, `problems` `["conclusion"]`, `stripped` 1); verify: `node scripts/ptp-skill-behavior-tests.js` fails exactly these cases.
- [x] 1.2 Same file: add `uncited-conclusion-stripped` (cited line + uncited `- owner: we should fix this`: exit 0, `stripped` 1), `sentinel-with-preamble` (`Here is the map:` + sentinel: exit 0, `lines` 1) and `cap-after-strip` (60 cited + 1 uncited: exit 0, `lines` 60); verify: the runner fails exactly the new cases.

## 2. Map check

- [x] 2.1 `scripts/ptp-scout-map-check.js` (brainstorm-scout): keep sentinel or cited lines, judge every existing rule on them, add `no-cited-lines`, print `stripped` always, rewrite in place only when `stripped > 0` and no problem, catch a write error as `rewrite-failed` exit 1, per `design.md`; update the header comment; verify: `node scripts/ptp-skill-behavior-tests.js` passes every case in `tests/cli/scout-map-check.json`.
- [x] 2.2 Assert the rewrite with a `node -e` script that copies maps under `os.tmpdir()` and runs the check: an uncited-stripped map then holds exactly the cited line plus LF; all-uncited and cited-conclusion maps are byte-unchanged; a read-only (`chmodSync 0o444`) stripped map exits 1 with `problems` `["rewrite-failed"]`; verify: the script exits 0.

## 3. Pre-step and agent

- [x] 3.1 `skills/ptp-run-at-model/references/scout-prestep.md` (run-at-model): line 14's failed-check ban spares a map that passed after stripping; step 4: the check strips uncited lines and rewrites the file; step 5 prints `scout map stripped: <n> uncited lines` when n > 0, keeping the omit rule. [prose-exempt: scout pre-step runs]; verify: `grep -c "scout map stripped: <n> uncited lines"` prints 1.
- [x] 3.2 `skills/ptp-run-at-model/behavior-tests.md`: add assertion `req-strip` requiring `scout map stripped` in `references/scout-prestep.md`, and pressure test "a stripped map is discarded" (requires hand-down plus the notice); verify: `node scripts/ptp-skill-behavior-tests.js` passes.
- [x] 3.3 `agents/ptp-brainstorm-scout.md` (brainstorm-scout) `## Return`: a bare `path` is not a citation; output begins with `-` or the sentinel, with no heading, preamble, blank line or closing line. [prose-exempt: scout spawns]; verify: `node scripts/check-prompt-budgets.js` lists only the 8 pre-existing `commands/backlog-*` violations.

## 4. Release

- [x] 4.1 `.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`: `0.25.0` → `0.25.1`, nothing else; verify: `node -e` parses both and asserts both equal `0.25.1`.
- [x] 4.2 `README.md` (plugin-docs): add a `0.25.1` changelog row above `0.25.0` saying the scout map check strips uncited lines instead of failing the map, tagged `0091_01`; verify: `grep -c '\*\*0.25.1\*\*' README.md` prints 1.

## 5. Verification

- [x] 5.1 `npx -y openspec validate 0091_01_scout-map-strip-uncited --strict` passes; `node scripts/ptp-test.js` passes except the 8 pre-existing `prompt-budgets` violations; `grep -rn "uncited-line" scripts tests skills agents` prints nothing.
