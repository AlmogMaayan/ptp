# Backlog draft-to-ready bulk promote

## Why

Promoting a full backlog of accepted-but-not-ready epics one at a time means one
`/ptp:backlog-edit` invocation per entry, each needing that entry's node id.  A single command that
promotes every `backlog` entry to `ready` in one shot removes that per-entry toil.

## Source

Part of splitting 'add ptp:backlog-add-multiple, ptp:backlog-draft-to-ready, and a markdown
readability/plain-English rule with blank lines excluded from the line budget' into slices
0077_01_backlog-add-multiple, 0077_02_backlog-draft-to-ready,
0077_03_markdown-readability-and-plain-english.  This slice has no dependencies.

## What Changes

These changes are captured as spec deltas to two capabilities: `backlog` (the command's behavior,
its transition performer, and its ownership) and `plugin-docs` (its README documentation and the
version bump).

- **Add command** `commands/backlog-draft-to-ready.md`, owned by the `ptp-backlog` skill.  It reads
  the board, enumerates every entry whose `status` is `backlog` (the enum's starting status, which
  the user calls "draft"), and runs one `backlog` → `ready` transition per entry.  Each promotion is
  its own operation of the ordered write sequence, since `ptp-backlog-write` forbids more than one
  `status` write per operation.  It is autonomous and touches only `backlog` entries.  An empty set
  is a reported no-op.
- **Add a performer** to the `backlog` → `ready` row of
  `skills/ptp-backlog/references/status-transitions.md`: `/ptp:backlog-draft-to-ready` joins
  `/ptp:backlog-edit` on that row, which stays unconditional and guard-free.  Update the "commands
  that perform rows" prose from three to four.
- **Own the command** in `skills/ptp-backlog/SKILL.md` (an `Owns command:` line).
- **Document** the command in `README.md`'s command catalog and Quick-reference card; manifests stay
  command-free (auto-discovered).
- **Version**: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` `0.14.4` →
  `0.15.0`, and add a `0.15.0` changelog row to `README.md`.

## Build state

GREEN
