# Brainstorm — 0085_05 delete telemetry commands, skills and scripts

## Problem

Slices 0085_01 to 0085_04 unwire every live consumer of ptp telemetry.  The capability itself still ships: 8 commands, 8 skills with 22 references, 2 scripts, and the local `telemetry` spec.

A handful of small mentions also still cite it.  They are in the router, the branch guard, the change selector, the cache heal, backlog-continue, the review loop and its tally reference, two pressure tests, and a linter comment.

This slice deletes the capability and clears those mentions.  After it, no live file outside `README.md` and `baselines/` cites `ptp-telemetry`, `ptp-otel-sink` or `/ptp:telemetry`.

## Decision

Delete the files outright and edit each mention in place.  Re-target the two pressure tests to real, surviving files.  PT-B1 moves to `scripts/ptp-scout-map-cache.js`'s `writeAtomic`, which also states no retry count.  PT-B6 moves to the `/ptp:status` report, citing `commands/status.md`.

Specs are handled two ways.

- `openspec/specs/telemetry/` is deleted by hand as a task.  An empty REMOVED delta aborts the archive CLI, and epic 0083 retired its `prd` specs the same way.

- Other specs this slice owns get ordinary deltas: `change-selector` (REMOVED), `review-cycle-tally` (REMOVED plus a renamed ADDED), and MODIFIED blocks for `fast-mode`, `compactness-linter`, `prompt-compaction`, `review-severity` and `workflow-packaging`.

A final sweep greps the live tree for any telemetry citation left behind and removes it.

## Alternatives

- **Hand-edit every spec.**  Rejected.  Deltas are how OpenSpec records a behavior change, and archive syncs them.  Hand edits are kept for the one spec the CLI cannot retire.

- **Leave the pressure tests pointing at deleted files.**  Rejected.  Their observable checks cite paths, so a grader could not run them.

## Assumptions

- Siblings own the specs of what they unwire: `token-baseline` (01), `run-at-model` and `full-apply-review-target` (02), `codex-mode`, `parallel-fanout`, `full-plan`, `plan-multiple` and `brainstorm-decompose` (03), `config` and `workspace` (04), `plugin-docs` (06).  This slice adds no delta to them.

- No change in this epic carries a delta against `specs/telemetry/`.  Otherwise its archive would fail after the hand deletion.

- `prompt-compaction`'s B1-measurement requirement stays.  It names a past change id and a record's fallback, not the capability.

- The on-disk `openspec/telemetry/` store stays as user data.
