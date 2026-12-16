## ADDED Requirements

### Requirement: README documents no telemetry surface

`README.md` SHALL document no telemetry surface in any section above `## Changelog`.  That text SHALL contain no `/ptp:telemetry` command, no `telemetry.*` configuration key, no `## Telemetry` section, no `ptp-telemetry` skill name, no telemetry receiver prerequisite, and no mention of `spans.csv` or `otelcol-contrib`.

The `## Changelog` rows that describe telemetry as it shipped SHALL stay unchanged, because the changelog is append-only history.

#### Scenario: The forward-looking README carries no telemetry text

- **WHEN** the text of `README.md` above `## Changelog` is searched, ignoring case, for `telemetry`, `otelcol` and `spans.csv`
- **THEN** no match is found

#### Scenario: Historical rows are preserved

- **WHEN** the `## Changelog` table is read
- **THEN** the rows from `0.2.5` to `0.20.0` that mention telemetry are present and unmodified

### Requirement: The 0.21.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.20.0` to `0.21.0` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).  Both files SHALL remain valid JSON.  The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.21.0` entry, in the existing `| **version** | prose |` row shape, directly above the `0.20.0` row.  That entry SHALL state that the telemetry capability is removed — the `/ptp:telemetry*` commands, their skills, the receiver and analysis scripts, the `telemetry.*` keys and the run wiring — tagged with slice ids `0085_01` to `0085_06`.  Existing entries SHALL NOT be modified.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after the bump
- **THEN** both declare `"0.21.0"`, neither contains `0.20.0`, and both parse as valid JSON

#### Scenario: The README records the removal in one changelog entry

- **WHEN** `README.md`'s `## Changelog` table is read
- **THEN** a single `0.21.0` entry heads the table, names the telemetry removal, and the rows below it are unmodified

## REMOVED Requirements

### Requirement: README documents the telemetry command and configuration keys

**Reason**: The `/ptp:telemetry` command and the `telemetry.*` keys are removed by epic 0085.

**Migration**: None.  The on-disk `openspec/telemetry/` store is left in place as user data.

### Requirement: README documents the telemetry sink, setup flow, and CSV schema

**Reason**: The telemetry receiver, its setup flow and `spans.csv` are removed by epic 0085.

**Migration**: None.  A `settings.local.json` `env` block from a past `setup` is left for the user to delete.

### Requirement: README documents the telemetry report and its concurrency invariant

**Reason**: `/ptp:telemetry report` is removed by epic 0085.

**Migration**: None.

### Requirement: The documentation describes the Codex telemetry shape that actually shipped

**Reason**: The Codex telemetry wiring is removed by epic 0085.

**Migration**: None.

### Requirement: README documents the /ptp:telemetry analyze subcommand

**Reason**: `/ptp:telemetry analyze` is removed by epic 0085.

**Migration**: None.  `/ptp:analyze` is unrelated and unchanged.
