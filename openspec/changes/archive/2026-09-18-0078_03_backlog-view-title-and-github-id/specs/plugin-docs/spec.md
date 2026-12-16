# plugin-docs Specification

## ADDED Requirements

### Requirement: README documents the `/ptp:backlog` title and GitHub-id display

`README.md` SHALL document, in both its backlog command catalog and its Quick-reference card, that the
`/ptp:backlog` view shows each entry's ticket title and its GitHub board node id.  Each location SHALL
keep the format it already uses: the command catalog's table row and the Quick-reference card's
arrow-and-comment column.  The documentation SHALL NOT describe the displayed id as a human GitHub
issue/PR number, and SHALL NOT claim the view shows an issue/PR number or URL.

The plugin manifests SHALL remain command-free: this documentation change SHALL add no manifest command
list entry.

#### Scenario: The README notes the title and GitHub id in both locations

- **WHEN** a reader looks up `/ptp:backlog` in the README command catalog and Quick-reference card
- **THEN** both note that the view shows each entry's title and its GitHub board node id, in the format
  the surrounding entries use, and neither calls the id a human issue/PR number

### Requirement: The 0.16.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL be bumped in lockstep in `.claude-plugin/plugin.json` (`.version`) and in
`.claude-plugin/marketplace.json` (`.plugins[0].version`), both moving to the same string `0.16.0`, and
both files SHALL remain valid JSON after it.  The two declarations must match because `/ptp:version` and
`/ptp:update` resolve the installed version from the former and the latest available version from the
latter, so any drift produces a false verdict for every installation.

The bump SHALL change nothing in either manifest but that version value: no other key, value, or
ordering in either file is touched by it.

`README.md`'s `## Changelog` table SHALL carry a `0.16.0` entry, in the table's existing
`| **version** | prose |` row shape and at the top of its descending-order table.  That entry SHALL name
the `/ptp:backlog` title-and-GitHub-id display change (0078_03).  Where a sibling slice of epic 0078 has
already created the `0.16.0` row, this change SHALL extend that one row's prose rather than add a second
`0.16.0` row, and SHALL preserve the sibling text.  Existing version-history entries below it SHALL NOT
be modified: the table is append-only history.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after the bump
- **THEN** `.version` in the former and `.plugins[0].version` in the latter are both `"0.16.0"`, and both
  files parse as valid JSON

#### Scenario: The README records the bump in one changelog entry

- **WHEN** `README.md`'s `## Changelog` table is read
- **THEN** exactly one `0.16.0` entry heads the table, its prose names the `/ptp:backlog` title-and-id
  display change, and the historical rows below it are unmodified
