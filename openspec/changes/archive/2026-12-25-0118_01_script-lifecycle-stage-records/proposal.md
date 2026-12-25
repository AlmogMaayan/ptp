# 0118_01_script-lifecycle-stage-records

## Why

Every agent that saves a stage record writes the file by hand, often with a throwaway script of its own.  That costs tokens on each run, and some older records ended up with the wrong shape.

One checked-in script can write the file, so the agent only supplies the values.

## Context

Part of splitting `0118_00_review-loop-slimming` into slices `0118_01_script-lifecycle-stage-records`, `0118_02_script-code-marker-fingerprint`, `0118_03_script-review-stage-records`, `0118_04_script-review-tally`, `0118_05_split-review-loop-by-kind`. This slice depends on no other slice.

## What Changes

- A new script, `scripts/ptp-stage-record.js`, writes one stage record.  It takes the folder, the kind and the fields, adds the time, checks the fields and replaces the file safely.

- It knows all eight kinds.  The record shapes stay the same.

- With `--update` it changes only the passed fields of a record that is already there.

- The writers of the `apply`, `archive`, `opus-recut`, `brainstorm-run` and `plan-run` records call the script.  Their text about temporary files and renames goes away, and they are told never to write a script of their own for a record.

- The script has a self-test, and `scripts/ptp-test.js` runs it.

- The version goes from 0.64.0 to 0.65.0, with a README changelog row.

Not changed: who writes a record, when, and with which values.  The check that `/ptp:archive` makes after its run stays.  The review records keep their current write steps, and the script says so when it writes a `code` record without a fingerprint.

## Capabilities

### Modified Capabilities

- `stage-records`: gains the script, its field check, its update mode and its failure rules, and requires every lifecycle writer to use it.

## Impact

- New file: `scripts/ptp-stage-record.js`.

- Edited instructions: `agents/ptp-apply.md`, `commands/apply.md`, `commands/archive.md`, `skills/ptp-archive-force/SKILL.md`, `skills/ptp-full/references/opus-recut.md` and `skills/ptp-run-at-model/references/authoring-run-records.md`.

- Edited tests: `scripts/ptp-test.js` and `scripts/ptp-apply-role-tests.js`.

- Edited release files: both version files and `README.md`.

## Build state

GREEN
