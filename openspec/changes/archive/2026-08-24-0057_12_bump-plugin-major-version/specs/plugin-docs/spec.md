# plugin-docs Specification

## ADDED Requirements

### Requirement: The 1.0.0 bump is declared in lockstep and recorded as a milestone, not a compatibility break

The plugin version SHALL be bumped in lockstep in `.claude-plugin/plugin.json` (`.version`) and in
`.claude-plugin/marketplace.json` (`.plugins[0].version`) — the bump moving both declarations
together to the same string, whatever that string is at the time — and both files SHALL remain valid
JSON after it. The two declarations must
match because `/ptp:version` and `/ptp:update` resolve the installed version from the former and the
latest available version from the latter, so any drift between them produces a false verdict for
every installation.

The bump SHALL change nothing in either manifest but that version value: no other key, value, or
ordering in either file is touched by it.

`README.md`'s version-history table SHALL gain exactly one new entry for `1.0.0`, in the table's
existing `| **version** | prose |` row shape and at the top of its descending-order table. That
entry SHALL state that the bump is a deliberate milestone marker for the token-reduction program
rather than a compatibility break, and that no command, skill, agent, workflow, or behavior changed
with it — because PTP publishes no API-compatibility contract tied to its version number, and a
reader who saw only the major digit would otherwise infer a breaking change that did not occur.

Existing version-history entries SHALL NOT be modified: the table is append-only history, so the
`0.2.38` row SHALL still read `0.2.38` and describe what shipped under that version.

The bump SHALL alter no command, skill, agent, workflow, or script, and SHALL NOT change how
`/ptp:version` or `/ptp:update` resolve or compare versions — only the value those commands read
moves. In particular the `version-command` capability SHALL be untouched by it, since it hardcodes
no version number anywhere.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after a
  version bump
- **THEN** `.version` in the former and `.plugins[0].version` in the latter are the same bumped
  string, and both files parse as valid JSON

#### Scenario: The bump changes no other manifest field

- **WHEN** the bump's diff for each manifest is inspected
- **THEN** the only difference in each file is its version value, every other key, value, and
  ordering being unchanged

#### Scenario: The README records the bump as a milestone, not a compatibility break

- **WHEN** `README.md`'s version-history table is read
- **THEN** a `1.0.0` entry heads the table, and it states that the bump is a deliberate milestone
  marker rather than a compatibility break and that no command, skill, agent, workflow, or behavior
  changed with it

#### Scenario: Historical version-history entries are preserved

- **WHEN** the version-history rows below the new entry are read
- **THEN** the `0.2.38` row is present and unmodified, still describing what shipped under `0.2.38`,
  and no earlier row has been renumbered or rewritten

#### Scenario: Version resolution behavior is unchanged

- **WHEN** `/ptp:version` runs after the bump
- **THEN** it resolves the installed and latest versions by exactly the method it used before,
  reporting the new value with no change to the resolution, fallback, or comparison rules
