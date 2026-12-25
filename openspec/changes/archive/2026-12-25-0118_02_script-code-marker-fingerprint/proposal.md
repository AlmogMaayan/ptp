# 0118_02_script-code-marker-fingerprint

## Why

A code review marker carries a fingerprint of the reviewed files.  Today every agent builds it by hand from a long set of rules, which is slow and easy to get wrong.

A script that computes it gives the same value every time.

## Context

Part of splitting `0118_00_review-loop-slimming` into slices `0118_01_script-lifecycle-stage-records`, `0118_02_script-code-marker-fingerprint`, `0118_03_script-review-stage-records`, `0118_04_script-review-tally`, `0118_05_split-review-loop-by-kind`. This slice depends on `0118_01_script-lifecycle-stage-records`.

## What Changes

- `scripts/ptp-stage-record.js write --kind code` computes the version 2 `fingerprint` and adds it, right before it writes the record.

- The version, shape and value of the fingerprint stay the same, so existing markers stay valid.

- When the fingerprint cannot be computed, the script leaves the field out, prints one line with the reason, writes the rest and succeeds.

- The script refuses a fingerprint from its caller.  With `--update` it keeps the recorded one.

- A change with very many files no longer hits the length limit of a Windows command line.

- The version goes to 0.66.0, with a README changelog row.

Not changed: no prompt, skill, command or agent file.  Nothing recomputes, compares or skips on a fingerprint.

## Capabilities

### Modified Capabilities

- `review-loop`: the stage-record script computes the code fingerprint.  The existing fingerprint rules stay as they are, except for the path arguments of one diff.
- `stage-records`: the script no longer writes every code record without a fingerprint.

## Impact

- New file: `scripts/ptp-code-fingerprint.js`.

- Edited: `scripts/ptp-stage-record.js`, both version files and `README.md`.

## Build state

GREEN
