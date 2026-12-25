`SCRIPT` is `scripts/ptp-stage-record.js`.  `LOOP` is `skills/ptp-review-loop`.  `ROLE` is `scripts/ptp-apply-role-tests.js`.  `BEHAVIOR` is `scripts/ptp-skill-behavior-tests.js`.

`design.md` holds the interface, rules, failure cases and fact owners.

## 1. Checks first

- [x] 1.1 Verify that both dependencies are applied; verify: `node SCRIPT --self-test`, `node ROLE` and `node BEHAVIOR` exit 0 and `ROLE` holds `(0118_03)`, else stop.
- [x] 1.2 In `ROLE`, require "the `tally` call" in each file of tasks 4.1, 4.3 and 4.4, and forbid `write-temp-then-rename` in those of 4.1.  For `agents/ptp-review.md`, require `ptp-stage-record.js tally` and forbid `tally --table`; verify: `node ROLE` fails on exactly these new rows, less `tally --table`.
- [x] 1.3 In `LOOP/behavior-tests.md`, repoint `tally-before-size-check` and add the four assertions, all per `design.md` § Checks; verify: `node BEHAVIOR` fails on exactly these five ids.

## 2. The script

- [x] 2.1 Add the `tally` data call to `SCRIPT`; verify: `node SCRIPT --self-test` passes with cases "tally sums iterations", "tally merges two phases", "tally adds a repeated reviewer", "tally fails on unknown count", "tally fails with no reviewer", "tally rejects bad input", "tally mismatch notice" and "tally writes no file".
- [x] 2.2 Add `--table` to the job in `SCRIPT`; verify: `node SCRIPT --self-test` passes with cases "table two phases", "table single reviewer", "table skip row", "table unknown cell", "table unknown reviewer", "table unknown column", "table empty", "table verbatim state", "table prompt caption" and "table cell escapes", each comparing the whole output.

## 3. The review loop

- [x] 3.1 Rewrite `LOOP/references/review-tally-table.md` as the calls, entry forms, notice, failure handling and encoding note; verify: `node BEHAVIOR` no longer lists `tally-table-call` or `tally-table-no-format`. [prose-exempt: callers that print a tally]
- [x] 3.2 Cut `LOOP/references/review-cycle-tally.md` to the cycle, counters, sum, `fixed` and `capped` rules, return contract and omit rule; verify: `node BEHAVIOR` lists only `tally-before-size-check` and `tally-script-call`. [prose-exempt: loop runs]
- [x] 3.3 In `LOOP/SKILL.md`, shorten both tally sections and the `reviewTally` field row.  Keep per-iteration counts as state, record them in steps (f) and (h), and run the calls at each terminal state; verify: `node BEHAVIOR` exits 0. [prose-exempt: loop runs]
- [x] 3.4 In `LOOP/references/bounded-review.md`, settle `fixed`, `capped` and `openFindings` before the report's `tally` call; verify: `grep -c "tally. call"` on it is above 0. [prose-exempt: loop runs that halt on size]

## 4. The callers

- [x] 4.1 In `commands/review-full.md`, `commands/review-plan-full.md` and `skills/ptp-review-brainstorm-full/SKILL.md`, point the tally item and `reviewTally` bullet at the `tally` call, drop its temporary-file text, and keep the printing terminal states and `0118_03`'s key rule; verify: `node ROLE` reports none of them. [prose-exempt: dual-reviewer runs]
- [x] 4.2 In `agents/ptp-review.md`, build `reviewTally` with one data call over both phases, and put a failure or notice in `notes`; verify: `node ROLE` does not report it. [prose-exempt: the ptp-review agent]
- [x] 4.3 In `skills/ptp-full/SKILL.md` and `skills/ptp-full/references/narrow-recheck.md`, draw every table through the `tally` call, send a rechecked slice's passes as entries of one call, and keep the whole-slice unknown rule; verify: `node ROLE` reports neither. [prose-exempt: /ptp:full and /ptp:full-plan runs]
- [x] 4.4 In `commands/brainstorm-full.md`, `skills/ptp-brainstorm-full/SKILL.md`, `skills/ptp-prompt-full/SKILL.md` and `skills/ptp-full-apply/SKILL.md`, draw or merge through the `tally` call, keeping each table's place and source; verify: `node ROLE` exits 0. [prose-exempt: runs of these commands]

## 5. Release

- [x] 5.1 Set version 0.68.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top `README.md` changelog row; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: changelog readers]

## 6. Verification

- [x] 6.1 Verify the deltas of `review-tally-format`, `review-cycle-tally` and `review-loop`: `node scripts/ptp-test.js` and `npx -y openspec validate 0118_04_script-review-tally --strict` exit 0, and `grep -rl "ptp-stage-record.js tally" commands/review-fix.md workflows` finds nothing.
