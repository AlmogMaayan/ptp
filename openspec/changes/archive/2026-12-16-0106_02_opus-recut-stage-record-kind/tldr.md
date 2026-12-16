# TL;DR

ptp keeps small "stage record" files in each change's `stages/` folder, one per step, like "apply finished" or "archived".

This change adds one more kind of record, `opus-recut.json`.  Later it will say what happened when ptp tried to cut an expensive "opus" slice into cheaper ones: split, declined, fell back, failed, or not needed.

Nothing writes this file yet.  A later slice does that.

`/ptp:status` now shows a short note on the plan line, such as `opus re-cut: declined`.  If there is no file, it says `opus re-cut: not checked`.

The record never blocks or skips anything.  The plugin version goes up to 0.43.0.
