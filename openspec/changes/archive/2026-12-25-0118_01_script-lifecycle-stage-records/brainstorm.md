## Decision

Add `scripts/ptp-stage-record.js` with one job, `write`, that can write all eight kinds of stage record.  Move the lifecycle writers onto it now.

The caller names the folder and the kind, and passes the fields as JSON on stdin.  The script adds `kind` and the time, checks the fields, and replaces the file safely.  `--update` changes only the passed fields of a record that is already there.

Each lifecycle writer keeps its own rules for who writes, when and which values.  It loses only the text about temporary files and renames (`agents/ptp-apply.md:94`, `commands/apply.md:68`, `commands/archive.md:95`, `skills/ptp-archive-force/SKILL.md:73`, `skills/ptp-full/references/opus-recut.md:45`, `skills/ptp-run-at-model/references/authoring-run-records.md:24`).

The field check is strict: an unknown field or a wrong value stops the write.  Hand-written records did drift.  62 of the archived records from August and September 2026 break the documented shape.  All 270 records written since October pass it.

## Alternatives

- Warn about a bad field and write anyway — rejected: the wrong shape would still reach the disk.
- Fields as command-line flags — rejected: `tests` and `reviewTally` are nested, and quoting differs between shells.
- A separate `update` job — rejected: the epic fixes `write` and `--update`.
- Only the five lifecycle kinds now — rejected: the epic fixes one field table for all eight kinds here.

## Assumptions

- Only `terminalState` is required, because the `stage-records` spec makes every other field optional.
- The script refuses a passed `kind`, `timestamp` or `fingerprint`.  It owns the first two, and the slice `0118_02_script-code-marker-fingerprint` adds the third.
- `--update` keeps every field that was not passed, even one the table does not know, so it never damages an old record.
- "Usable record" means what the tolerant read of the `stage-records` spec means: right `kind`, known `terminalState`.
- The two combined archive skills need no edit.  They point at `/ptp:archive` step 6 and describe no write steps (`skills/ptp-archive-and-deploy/SKILL.md:78`, `skills/ptp-archive-and-merge-to-master/SKILL.md:79`).
- The `archive-and-deploy` and `full-plan` specs need no delta.  Both ask for a safe write into `stages/`, and the script does that.
- Review writers keep their own steps for now, so the spec allows both ways for a review record.
