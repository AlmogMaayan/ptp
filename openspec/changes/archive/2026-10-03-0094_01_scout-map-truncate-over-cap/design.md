# Design: 0094_01_scout-map-truncate-over-cap

## Decisions

- Order is strip, then truncate, then judge.  The check strips uncited lines first (`scripts/ptp-scout-map-check.js:28`), keeps the first 60 survivors, then pops tail lines while the kept words exceed 900 and more than one line is kept.  Rejected: truncating before the strip, because an uncited line would then use up one of the 60 slots.

- A problem on a dropped line is forgiven.  `sentinel-not-alone` and `conclusion` are judged on the kept lines only, since a dropped line reaches neither part (i) nor the cache.

- The lone-line floor is the one cap failure.  When a single kept line still exceeds 900 words, the check fails with `too-many-words`.  Rejected: cutting words inside a line, because that could cut its `path:line` citation off.

- `too-many-lines` is removed.  The truncation makes it impossible.

## Interfaces

stdout stays one JSON object, now `{ ok, lines, words, stripped, truncated, problems }`.  `truncated` is always present and is `0` when nothing was cut.  `lines` and `words` count the kept lines after truncation.  The exit-2 path keeps its empty stdout.

The rewrite runs when `stripped + truncated > 0` and no problem remains.  The file then holds the kept lines joined by LF, with a trailing LF.  A failed write is still `rewrite-failed`.

## Invariants / flow

- The failure set is exactly `empty`, `no-cited-lines`, `sentinel-not-alone`, `conclusion`, `too-many-words` (lone line only) and `rewrite-failed`.

- A map within both caps with nothing stripped is never written, so it stays byte-identical.

- On exit 0 the pre-step prints `scout map stripped: <n> uncited lines` and `scout map truncated: <n> lines`, each only when its count is above 0.  Part (i) and the cache `store` then read the same rewritten temp file.
