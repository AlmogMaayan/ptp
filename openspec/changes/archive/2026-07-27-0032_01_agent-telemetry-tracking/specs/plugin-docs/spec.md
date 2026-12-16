# plugin-docs Specification

## ADDED Requirements

### Requirement: README documents the telemetry command and configuration keys

`README.md` SHALL list `/ptp:telemetry` in its command catalog alongside the other ptp commands, and
SHALL document the `telemetry.mode` and `telemetry.root` keys in its `## Configuration` section — both
in the example configuration JSON block and as a dedicated `### telemetry.mode and telemetry.root`
subsection following the existing per-key subsections.

That subsection SHALL state the default (`telemetry.mode` is `off`, `telemetry.root` is
`openspec/telemetry`), that with the mode off every ptp command behaves exactly as it did before
telemetry existed, that telemetry writes are fire-and-forget and can never fail a ptp command, and
that the store lives outside the change folder so `/ptp:archive` does not relocate it.

The `/ptp:config` quick-reference material SHALL list the two new parameters, so the documented
parameter set matches the skill's registry.

The plugin version in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` SHALL be
bumped in lockstep, and the README's version history SHALL record the addition, as every prior slice
has done.

#### Scenario: The command catalog lists the telemetry command

- **WHEN** `README.md`'s command catalog is read
- **THEN** `/ptp:telemetry` appears in it with a one-line description naming its `status` subcommand

#### Scenario: The configuration section documents both keys and their defaults

- **WHEN** `README.md`'s `## Configuration` section is read
- **THEN** `telemetry.mode` and `telemetry.root` appear in the example JSON block and in a dedicated
  subsection stating their defaults, the byte-identical off behavior, the never-fail rule, and the
  archive-stability rationale for the store location

#### Scenario: Documented parameters match the registry

- **WHEN** the parameter set documented in `README.md` is compared with the registry in
  `skills/ptp-config/SKILL.md`
- **THEN** the two sets are identical, with `telemetry.mode` and `telemetry.root` present in both

#### Scenario: Plugin and marketplace versions stay in lockstep

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after this
  change
- **THEN** both declare the same bumped version, and the README version history records the change
