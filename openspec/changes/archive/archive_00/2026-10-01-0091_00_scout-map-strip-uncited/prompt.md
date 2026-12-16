# Prompt

## Understanding

### Problem

The brainstorm scout broke its own contract.

`agents/ptp-brainstorm-scout.md:35-37` already says every line must carry a `path:line` citation.  The scout still returned 5 uncited lines in a 60-line map.

The downstream chain then threw the whole map away:

- `scripts/ptp-scout-map-check.js:39` fails the whole map on any uncited line (`uncited-line`).
- `skills/ptp-run-at-model/references/scout-prestep.md` step 5 (line 25) then omits part (i) and never retries.
- `skills/ptp-run-at-model/references/scout-map-cache.md:10` stores a map only after exit 0, so one slip also leaves the next run in the epic cold.

All 60 lines were discarded over 5 bad ones.

### Goal

Change the ptp plugin so a scout map with a few uncited lines is salvaged, not discarded.

The user authorised fixing the plugin and said to choose the solution independently.  The user's earlier options table (A strip, B retry, C scout self-check, D stronger model) is NOT binding.  The user withdrew the "do it or log it?" question.

### Recommended solution

This is the assistant's own analysis.  Strip-and-keep in the check is the load-bearing fix.  A small tightening of the scout agent file is the rate reducer.

- `scripts/ptp-scout-map-check.js`: drop every non-sentinel line with no `path:line` citation.  Rewrite the temp file in place with the remaining lines.  Report a `stripped` count in the JSON.  Fail only with `no-cited-lines` when nothing cited remains.  All other problems (conclusion, caps, sentinel-not-alone, empty) still fail the whole map.  Wrap the rewrite so a write failure reports `rewrite-failed` with exit 1, rather than throwing with empty stdout.
- `skills/ptp-run-at-model/references/scout-prestep.md`: step 4 describes the stripping.  Step 5 hands down the rewritten map and prints `scout map stripped: <n> uncited lines` when n > 0.  It still omits with `scout map omitted: <reason>` on a spawn error, an empty result, or a failed check.  Reword the line-14 rule "MUST NOT supply a map that failed the map check" so a map that passed after stripping is allowed.  Never STOP, never retry.
- `agents/ptp-brainstorm-scout.md`: tighten the Return contract.  A bare `path` is not a citation.  Output begins with `-` or the sentinel.  No heading, preamble, blank line, or closing line.  Change only the agent file, not `skills/ptp-brainstorming/SKILL.md`.  That skill's `path`-or-`path:line` rule at lines 36-37 serves the capsule writer and is the likely source of the scout's confusion.
- `tests/cli/scout-map-check.json`: replace the `uncited-line` case with three cases.  One is a stripped-and-passes case.  One is an all-uncited case (`no-cited-lines`).  One is an uncited-plus-conclusion case.  Add a stripped case to `skills/ptp-run-at-model/behavior-tests.md`, which today covers only the omitted path (around line 267).
- `skills/ptp-run-at-model/references/scout-map-cache.md:10` needs no edit if the rewrite is in place.  The cache then stores the stripped map.
- Per the project CLAUDE.md: bump `plugin.json` and `marketplace.json` (0.25.0 -> 0.25.1) and add a README changelog row.

### Rejected options

- Retry once: an extra spawn, and it contradicts the "never retry" rule.
- Scout self-check: impossible, because the scout has Read, Glob, and Grep only.
- Stronger scout model: costs more and is still probabilistic.
- Accepting a bare `path` in the regex: does nothing for headers or footers.

### Why the scout slips

This is likely, not confirmed.  The failing maps were not seen.

The agent file at line 21 defers to `ptp-brainstorming`, which permits `path` or `path:line`.  The agent's own contract at line 37 demands `path:line` only, with no example of a forbidden line.

### Risks of strip-and-keep

- A legitimate but uncited finding is dropped.  The cost is low, because the main run treats the map as an index only and re-scans gaps.
- The checker gains a write side effect.
- A contract breach is hidden behind a count.  The notice mitigates this.  A persistently high n signals that the prompt needs revisiting.
- A 65-line map with 6 uncited lines now passes at 59.

### Current state

Nothing is implemented.

An earlier trial edit of the same fix was made and then reverted at the user's request.  The working tree was clean at 28f700c.

No code is to be changed as part of this prompt-writing step.

## Assumptions

- "Strip" means dropping the whole line.  The 60-line / 900-word caps are evaluated on the stripped map.
- The rewrite is in place, not a separate output.
- The map stays index-only.  The main run cites only code it read.
- The scout agent file is in scope.
- An uncited line that also matches the conclusion words is stripped silently.  The count stays visible.
- The version bump is 0.25.1.
- Planning is fresh.  The earlier trial diff is not reused.
- The last four items were open questions with these defaults.  The user has not overridden them.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-10-01.
