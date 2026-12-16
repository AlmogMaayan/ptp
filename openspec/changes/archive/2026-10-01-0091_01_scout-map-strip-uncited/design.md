# Design: 0091_01_scout-map-strip-uncited

## Decisions

- Strip before judging — the check sorts each non-blank line into kept or stripped first, then runs every existing rule on the kept lines only; `lines` and `words` count the kept lines.
- The citation test is unchanged — a line is kept when it is the sentinel or matches `[\w./\\:-]+:\d+` (`scripts/ptp-scout-map-check.js:39`).
- Rewrite only a passing, stripped map — the file is written only when `stripped > 0` and no problem remains; rejected: rewriting on every failed check, because a failed map is never handed down or stored, and the scout's original output then stays for debugging.
- A write failure exits 1 — it sets `ok` false and `problems` `["rewrite-failed"]` and prints the JSON; rejected: exit 2, because exit 2 promises an unreadable file with empty stdout (`scripts/ptp-scout-map-check.js:5`).

## Interfaces

stdout stays one JSON object, now `{ ok, lines, words, stripped, problems }`.  `stripped` is always present and is `0` when nothing was dropped.  The exit-2 path keeps its empty stdout.

The rewritten file holds the kept lines joined by LF, with a trailing LF.

## Invariants / flow

- With no non-blank line the only problem is `empty`; with non-blank lines but nothing kept the only problem is `no-cited-lines`.
- A map with nothing stripped is never written, so a clean map stays byte-identical.
- On exit 0 the pre-step reads `stripped` and prints `scout map stripped: <n> uncited lines` only when `n > 0`.  Part (i) and the cache store then read the same temp file, so both get the stripped map.
