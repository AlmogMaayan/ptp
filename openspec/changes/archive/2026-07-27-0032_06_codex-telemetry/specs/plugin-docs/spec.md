# plugin-docs Specification

## ADDED Requirements

### Requirement: The documentation describes the Codex telemetry shape that actually shipped

The README and `commands/telemetry.md` SHALL describe the Codex telemetry shape that actually shipped — **shape R**, the repository-scoped outcome the decision record selected — and SHALL NOT describe the shape that was not selected.

The README SHALL carry the Codex half of the telemetry walkthrough: the second,
separately-consented setup step; that its target is repository-scoped; that what `setup` authorizes carries
the store's ingestion credential with the value never shown — describing the **form** the decision
selected, which has no Codex configuration file of its own, so the README documents the
repository-scoped telemetry-consent record, the credential source, and the per-invocation wiring instead
of claiming a configuration file was written; that declining leaves Claude-side
telemetry working; the degradation table including the `required`-with-CLI-absent case and the
credential-rejected case alongside the unconfigured case; and the `status` Codex preflight with its
port-mismatch and credential-mismatch checks and its delivery-not-verified scoping. `commands/telemetry.md`
SHALL reflect both extended subcommands. Neither SHALL name a metrics exporter, and both SHALL record
metrics as out of scope for this slice rather than as an emptied column.

The documentation SHALL state that Codex telemetry adds no ptp gate and that
`codex.mode` is the only authority over whether Codex runs, and SHALL NOT describe any user-global Codex
configuration, since none is written.

`.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` SHALL be bumped in lockstep to the
same version, and the README version-history entry SHALL describe the shape that shipped.

#### Scenario: The README documents the shipped shape only

- **WHEN** the documentation is read after the change
- **THEN** it describes the selected shape's behavior and contains no description of the unselected
  shape

#### Scenario: No user-global configuration is documented

- **WHEN** the Codex telemetry documentation is inspected
- **THEN** it describes no user-global Codex configuration and no cross-repository repointing behavior,
  because none is written

#### Scenario: The manifests are bumped in lockstep

- **WHEN** the change ships
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` declare the same bumped
  version and the README version-history entry describes the shipped shape
