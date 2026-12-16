## REMOVED Requirements

### Requirement: `/ptp:archive-and-merge-to-master` resolves its selector via the shared grammar

**Reason**: Its empty-selector clause and scenario defer to an `openspec list` disambiguation that no longer exists, and a modification cannot drop that scenario.

**Migration**: See the added requirement "`/ptp:archive-and-merge-to-master` resolves its selector, an empty one as epic:all", which keeps every other clause.

## ADDED Requirements

### Requirement: `/ptp:archive-and-merge-to-master` resolves its selector, an empty one as epic:all

The `/ptp:archive-and-merge-to-master` command SHALL resolve its change argument through the shared `ptp-change-selector` grammar as a set-capable consumer, accepting the `epic:all`, `epic:XXXX`, bare id, and `story:NN` selector forms, and SHALL be registered as a set-capable consumer (Role B) in §5 of `skills/ptp-change-selector/SKILL.md`.  When the selector resolves to more than one change, the command SHALL operate on every resolved change in `(epic, story)` ascending order.

An empty selector SHALL resolve exactly as `epic:all`, per the archive-family resolution in `ptp-change-selector`.  The command SHALL ask no question about which change to archive.

#### Scenario: epic:all selector resolves to all active changes

- **WHEN** `/ptp:archive-and-merge-to-master epic:all` is invoked
- **THEN** the command resolves the selector through `ptp-change-selector` to all active changes across every epic in `(epic, story)` ascending order and treats that resolved set as the changes to archive

#### Scenario: empty selector resolves as epic:all

- **WHEN** `/ptp:archive-and-merge-to-master` is invoked with no selector
- **THEN** the command resolves the same changes and covered epics that `epic:all` resolves, in `(epic, story)` ascending order, and asks no question about which change to archive

#### Scenario: archive-and-merge-to-master is registered as a set-capable consumer

- **WHEN** the §5 command-roles list in `skills/ptp-change-selector/SKILL.md` is read
- **THEN** `archive-and-merge-to-master` appears in the Role B set-capable-consumers list
