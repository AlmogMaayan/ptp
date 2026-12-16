## ADDED Requirements

### Requirement: README documents the opus re-cut and the 0.40.0 bump

The `/ptp:full` and `/ptp:full-plan` rows of `README.md` SHALL say that a slice whose `effort.md` explicitly rates it `opus` is offered one best-effort re-cut aimed at sonnet-rated children, and that a declined attempt is a no-op.  They SHALL keep their existing `NEEDS SPLIT` re-cut text.

The README *Key reference* table and `skills/ptp-config/SKILL.md` SHALL gain no opus re-cut key.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move from `0.39.0` to `0.40.0`, changing nothing else.  The changelog SHALL gain one `0.40.0` row directly above the `0.39.0` row, tagged `0103_01–0103_05`.  Existing rows SHALL NOT change.

#### Scenario: Both orchestrator rows describe the opus re-cut

- **WHEN** the README `/ptp:full` and `/ptp:full-plan` rows are read
- **THEN** each says an explicitly `opus`-rated slice is offered a best-effort re-cut aimed at sonnet-rated children and that a declined attempt is a no-op, and each still names the `NEEDS SPLIT` re-cut

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare `0.40.0`, one `0.40.0` row tagged `0103_01–0103_05` heads the changelog, and the `0.39.0` row below it is unchanged
