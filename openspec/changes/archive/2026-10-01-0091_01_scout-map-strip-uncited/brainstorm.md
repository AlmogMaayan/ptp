# Brainstorm: 0091_01_scout-map-strip-uncited

## Decision

The map check salvages a map with a few uncited lines instead of failing it whole.

`scripts/ptp-scout-map-check.js:37-39` fails the whole map with `uncited-line`.  The pre-step then omits part (i) without retry (`skills/ptp-run-at-model/references/scout-prestep.md:25`).  The cache stores only after exit 0 (`skills/ptp-run-at-model/references/scout-map-cache.md:10`), so the next run in the epic starts cold.

The check will drop every non-sentinel line with no `path:line` citation and judge every other rule on the lines that remain.  It rewrites the map file in place and reports a `stripped` count.  It fails with `no-cited-lines` when nothing cited is left.

The rewrite is in place because both readers use that same temp file.  Part (i) is built from it (`scout-prestep.md:23-25`) and `store --map` reads it (`scripts/ptp-scout-map-cache.js:85`), so neither reader changes.

The pre-step prints `scout map stripped: <n> uncited lines` when n > 0, so the breach stays visible.

The scout's Return section is tightened to cut the slip rate (`agents/ptp-brainstorm-scout.md:33-37`).  A bare `path` is not a citation, and the output has no heading, preamble, blank line or closing line.  The likely cause is `agents/ptp-brainstorm-scout.md:21` deferring to `ptp-brainstorming`, which allows `path` or `path:line` (`skills/ptp-brainstorming/SKILL.md:36`).  That skill stays unchanged, because the rule serves the capsule writer.

## Alternatives

- Retry the scout once — rejected: an extra spawn, and it breaks the "never retry" rule at `scout-prestep.md:25`.
- Let the scout check its own map — rejected: it has only `Read`, `Glob` and `Grep` (`agents/ptp-brainstorm-scout.md:4`).
- Run the scout on a stronger model — rejected: it costs more and is still probabilistic.
- Accept a bare `path` in the regex — rejected: it does not fix headings or closing lines, and the cache keys on `path:line` (`scripts/ptp-scout-map-cache.js:44`).
- Write the stripped map to a second file — rejected: both readers would need a new path.

## Assumptions

- Stripping drops the whole line, and the 60-line and 900-word caps are measured after stripping — the prompt's stated default.
- An uncited line holding a conclusion word is dropped without a `conclusion` problem — the stripped count still shows it.
- A sentinel passes once an uncited preamble beside it is dropped — the sentinel rule (`scripts/ptp-scout-map-check.js:34`) sees only kept lines.
- The map stays an index only — the part (i) rules at `scout-prestep.md:9-12` are unchanged.
- The release is 0.25.1 — `.claude-plugin/plugin.json:4` reads `0.25.0`, and the project CLAUDE.md requires a bump per change.
