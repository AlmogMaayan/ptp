## REMOVED Requirements

### Requirement: telemetry.root stays repository-relative under the third layer

**Reason**: ptp no longer has a telemetry store, so no repository-anchored telemetry path remains.

**Migration**: None.  A `telemetry.root` value left in a config layer is inert.

### Requirement: Telemetry remains anchored to the repository root

**Reason**: ptp no longer has a telemetry store, so no repository-anchored telemetry path remains.

**Migration**: None.  An existing `openspec/telemetry/` directory is untracked user data and is left alone.

## MODIFIED Requirements

### Requirement: Defining workspace resolution changes no existing behavior

Introducing this capability SHALL change no existing ptp behavior. No file under `commands/`,
`agents/`, or `workflows/` SHALL be modified, and no pre-existing file under `skills/` SHALL be
modified other than by this change's own additions. No existing capability's specification SHALL be
amended except `skill-behavior-tests`, which gains the pass that executes this resolver's cases.

This capability SHALL NOT re-anchor any `openspec/` path used by an existing command, SHALL NOT
introduce a configuration merge, SHALL NOT change any branch name, and SHALL NOT change the backlog
board; those belong to later slices of this epic.

#### Scenario: The change touches only its own new surfaces

- **WHEN** the change's file list is inspected after it is applied, disregarding its own
  `openspec/changes/0060_01_workspace-root-resolver/` planning artifacts
- **THEN** it adds `skills/ptp-workspace/`, `scripts/ptp-resolve-workspace.js`, and `tests/cli/`,
  modifies only `scripts/ptp-skill-behavior-tests.js`, and modifies no file under `commands/`,
  `agents/`, or `workflows/`

#### Scenario: Telemetry stays repo-anchored

- **WHEN** the workspace capability is inspected after telemetry's removal
- **THEN** it names no telemetry store, no `telemetry.root` rule, and no repository-anchored exception

### Requirement: Every openspec path in ptp text is workspace-relative

`skills/ptp-workspace/SKILL.md` SHALL state that every `openspec/…` literal appearing in ptp
commands, skills, agents, workflows, and scripts is relative to the **resolved workspace root**, not to the
repository root and not to whatever directory a step happens to run in. This single statement SHALL be
the anchoring rule for all such literals, so that adding the workspace concept requires no rewrite of
the bare relative paths already spelled throughout ptp text.

The rule SHALL name no exception, and SHALL state that an exception requires amending this
capability rather than being introduced by analogy.

#### Scenario: A bare openspec literal resolves under the workspace root

- **WHEN** a ptp step reads a bare literal such as `openspec/changes/<change-id>/` from ptp text and
  the resolved workspace root is a subdirectory of the repository
- **THEN** the path it resolves is `<resolved workspace root>/openspec/changes/<change-id>/`, and no
  per-file rewrite of that literal was required to make it so

#### Scenario: The exception list is closed

- **WHEN** any `openspec/…` surface is claimed to be repository-root anchored
- **THEN** the claim is not admitted by analogy, and admitting it requires amending this capability
