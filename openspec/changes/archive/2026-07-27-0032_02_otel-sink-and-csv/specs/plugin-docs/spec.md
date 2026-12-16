# plugin-docs Specification

## ADDED Requirements

### Requirement: README documents the telemetry sink, setup flow, and CSV schema

`README.md` SHALL document the telemetry sink surface added by this change: the `/ptp:telemetry`
subcommands `setup`, `start`, `stop`, and `export`, the `telemetry.port` configuration key, and the
prerequisite that Node is required to run the bundled receiver.

It SHALL include a short opt-in walkthrough in the documented order — set `telemetry.mode=on`, run
`/ptp:telemetry setup` **once** and confirm the `settings.local.json` `env` diff, restart Claude Code so the
`env` block takes effect, then do ptp work and read `openspec/telemetry/<epic>/spans.csv`. The restart
SHALL be stated explicitly, together with the fact that until it happens the auto-start preamble advises
it rather than starting a receiver, so a user does not read the missing rows as a failure. It SHALL state that the receiver starts itself from then on, that
`/ptp:telemetry start` is therefore never required per epic and remains only as a manual override
alongside `stop` and `status`, and that `setup` by contrast is never automatic because it writes a
Claude Code setting. It SHALL state how to opt back out — `telemetry.mode=off` disables the auto-start,
`/ptp:telemetry stop` takes down a running receiver — and SHALL note that nothing stops the receiver
automatically, so `status` reports an auto-started receiver's provenance and start time.

It SHALL state that `/ptp:telemetry export` takes no flag and no argument, that every invocation
re-derives every `spans.csv` globally from the raw store, and that it requires the receiver to be
**stopped** — documenting stop → `export` → restart as the repair path for a damaged CSV or a
`tool_class` mapping-table correction, so the refusal is understood rather than read as a bug. The
repair path's precondition SHALL be stated with it: because the auto-start preamble brings the receiver
back up on the next command routed through `ptp-run-at-model`, `export` SHALL be run directly after the
`stop`, with `telemetry.mode=off` named as the way to guarantee no receiver reappears in between.

It SHALL include a `spans.csv` column reference listing all 26 columns in order, and SHALL document the
`tool_class` buckets so a reader can interpret the "repo search versus builds and tests" split.

It SHALL document the `otelcol-contrib` file-exporter configuration as a supported alternative sink,
stating that the per-epic store layout, the run ledger, and the CSV schema are identical under either
sink.

It SHALL state that `/ptp:telemetry setup` is the single exception to ptp's never-write-a-Claude-Code-
setting rule, that it is confirm-first, and that every other ptp step remains advisory.

It SHALL document the **per-store ingestion credential** `setup` creates, because it is a new secret
file appearing inside the user's own repository: that it lives at
`<telemetry.root>/.ptp-telemetry-credential`, that it is created once and reused by later `setup` runs,
that it is added to the store's `.gitignore` and must not be committed or shared, that the receiver
rejects every batch **that reaches its write path** without it — the wording matters, because a batch
stopped by the earlier mode or port-drift gate is accepted and discarded rather than rejected, and
either way nothing is written — which is what stops a second repository's spans landing in this
store, and that a credential mismatch is why the auto-start preamble may advise re-running `setup`
plus a restart. It SHALL state that `status` reports the credential's match verdict without printing
its value.

#### Scenario: The credential is documented as a secret, not left to be discovered

- **WHEN** a reader finds `.ptp-telemetry-credential` in their telemetry store and consults the README
- **THEN** the README explains what created it, that it is gitignored and must not be committed or
  shared, that the receiver rejects any batch reaching its write path without it, and that `status`
  reports only its match verdict and never its value

The plugin version in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` SHALL be
bumped in lockstep and the README version history SHALL record the change.

#### Scenario: The opt-in walkthrough is documented in order

- **WHEN** a reader follows the README's telemetry section
- **THEN** the documented order is configure, run `setup` once with confirmation, restart Claude Code,
  run ptp work, read the
  CSV — with no per-epic `start` step — and the README states that the receiver auto-starts, that
  `start` / `stop` / `status` remain the manual override, and that `setup` is never automatic

#### Scenario: The CSV column reference matches the schema

- **WHEN** the README's `spans.csv` column reference is compared with the implemented column set
- **THEN** both list the same 26 columns in the same order, beginning with `schema_version`

#### Scenario: The alternative sink is documented

- **WHEN** the README's telemetry section is read
- **THEN** the `otelcol-contrib` alternative is described, together with the statement that the store
  layout, ledger, and CSV schema are unchanged under it

#### Scenario: Versions stay in lockstep

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after this
  change
- **THEN** both declare the same bumped version and the README version history records the change
