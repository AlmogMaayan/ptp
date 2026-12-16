# plugin-docs Specification

## ADDED Requirements

### Requirement: The 0.7.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL be bumped in lockstep in `.claude-plugin/plugin.json` (`.version`) and in
`.claude-plugin/marketplace.json` (`.plugins[0].version`), both moving to the same string `0.7.0`,
and both files SHALL remain valid JSON after it. The two declarations must match because
`/ptp:version` and `/ptp:update` resolve the installed version from the former and the latest
available version from the latter, so any drift produces a false verdict for every installation.

The bump SHALL change nothing in either manifest but that version value: no other key, value, or
ordering in either file is touched by it.

`README.md`'s `## Changelog` table SHALL gain exactly one new entry for `0.7.0`, in the table's
existing `| **version** | prose |` row shape and at the top of its descending-order table. That
entry SHALL name the new top-level `tdd` config key (values `advisory | mandatory`, default
`advisory`) and summarize the epic's behavior changes across its slices. Existing version-history
entries SHALL NOT be modified: the table is append-only history.

The bump SHALL alter no command, skill, agent, workflow, or script, and SHALL NOT change how
`/ptp:version` or `/ptp:update` resolve or compare versions — only the value those commands read
moves.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after the
  bump
- **THEN** `.version` in the former and `.plugins[0].version` in the latter are both `"0.7.0"`, and
  both files parse as valid JSON

#### Scenario: The bump changes no other manifest field

- **WHEN** the bump's diff for each manifest is inspected
- **THEN** the only difference in each file is its version value, every other key, value, and
  ordering being unchanged

#### Scenario: The README records the bump as one changelog entry naming the tdd key

- **WHEN** `README.md`'s `## Changelog` table is read
- **THEN** a single `0.7.0` entry heads the table, naming the `tdd` config key and its
  `advisory | mandatory` values and `advisory` default, and the historical rows below it are
  unmodified

#### Scenario: Version resolution behavior is unchanged

- **WHEN** `/ptp:version` runs after the bump
- **THEN** it resolves the installed and latest versions by exactly the method it used before,
  reporting the new value with no change to the resolution, fallback, or comparison rules
