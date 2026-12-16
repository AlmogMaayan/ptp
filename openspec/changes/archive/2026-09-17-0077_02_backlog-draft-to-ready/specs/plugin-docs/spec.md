# plugin-docs Specification

## ADDED Requirements

### Requirement: README documents `/ptp:backlog-draft-to-ready`

`README.md` SHALL document `/ptp:backlog-draft-to-ready` in both its command catalog and its
Quick-reference card, each in the format its own location already uses (the command catalog's table
and the Quick-reference card's arrow-and-comment column).  The entry SHALL state that the command promotes every `backlog`
(parked) entry to `Ready` in one invocation, that it touches no entry in any other status, and that it
is autonomous.  It SHALL NOT state that the command creates, deletes, or runs entries.

The plugin manifests SHALL remain command-free: `/ptp:backlog-draft-to-ready` SHALL be discovered from
`commands/backlog-draft-to-ready.md` by the plugin's auto-discovery mechanism, and SHALL NOT be added
to any manifest command list.

#### Scenario: The command appears in both README locations

- **WHEN** a reader looks for `/ptp:backlog-draft-to-ready` in the README
- **THEN** it appears in the command catalog and in the Quick-reference card, in the same format as
  the surrounding entries, describing a one-shot promotion of every parked entry to `Ready`

### Requirement: The 0.15.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL be bumped in lockstep in `.claude-plugin/plugin.json` (`.version`) and in
`.claude-plugin/marketplace.json` (`.plugins[0].version`), both moving to the same string `0.15.0`,
and both files SHALL remain valid JSON after it.  The two declarations must match because
`/ptp:version` and `/ptp:update` resolve the installed version from the former and the latest
available version from the latter, so any drift produces a false verdict for every installation.

The bump SHALL change nothing in either manifest but that version value: no other key, value, or
ordering in either file is touched by it.

`README.md`'s `## Changelog` table SHALL gain exactly one new entry for `0.15.0`, in the table's
existing `| **version** | prose |` row shape and at the top of its descending-order table.  That
entry SHALL name the new `/ptp:backlog-draft-to-ready` command (0077_02).  Existing version-history
entries SHALL NOT be modified: the table is append-only history.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after the
  bump
- **THEN** `.version` in the former and `.plugins[0].version` in the latter are both `"0.15.0"`, and
  both files parse as valid JSON

#### Scenario: The README records the bump as one changelog entry naming the command

- **WHEN** `README.md`'s `## Changelog` table is read
- **THEN** a single `0.15.0` entry heads the table, naming `/ptp:backlog-draft-to-ready`, and the
  historical rows below it are unmodified
