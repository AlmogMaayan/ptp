# plugin-docs delta — compact plan outputs and the single-sourced OpenSpec skills

## ADDED Requirements

### Requirement: Documentation describes the compact `/ptp:plan` output set

`README.md` and the `ptp` umbrella skill (`skills/ptp/SKILL.md`) SHALL describe `/ptp:plan`'s outputs
as `proposal.md`, `tasks.md`, `effort.md`, `specs/<capability>/spec.md` deltas, and a **conditional**
`design.md`, followed by `npx -y openspec validate <id> --strict`. Neither document SHALL list
`TLDR.md` as an output, an input, or an artifact of any ptp step, and neither SHALL describe
`design.md` as unconditionally produced.

Both documents SHALL state that `effort.md` is read as a single `{model}.{effort}` line and SHALL NOT
document a justification body as required content.

The documentation SHALL remain tolerant in what it describes reading: it SHALL NOT claim that a change
folder containing `TLDR.md` or a multi-line `effort.md` is invalid, because changes created under the
older contract keep those files.

#### Scenario: README plan table omits TLDR and marks design conditional

- **WHEN** a reader consults the README's Plan command table
- **THEN** the `/ptp:plan` row names `proposal.md`, `tasks.md`, `effort.md`, and the spec deltas,
  marks `design.md` as written only when the change carries non-obvious design, makes no mention of
  `TLDR.md`, and still names the strict validate that closes the step

#### Scenario: The umbrella skill's artifact table matches

- **WHEN** a reader consults the `ptp` umbrella skill's per-command artifact table
- **THEN** the `/ptp:plan` row lists the same output set as the README, names no `TLDR.md`, and
  describes `design.md` as conditional

### Requirement: Documentation names the single source of the vendored OpenSpec skills

`README.md` SHALL document that the OpenSpec skills are maintained in exactly one place —
`skills/openspec-*/` — that `.claude/skills/openspec-*/` and `.codex/skills/openspec-*/` are generated
copies that SHALL NOT be hand-edited, and that `node scripts/sync-openspec-skills.js` regenerates them
while `node scripts/sync-openspec-skills.js --check` verifies them without writing.

#### Scenario: A contributor learns where to edit an OpenSpec skill

- **WHEN** a contributor reads the README looking for where to change `openspec-explore`'s behavior
- **THEN** the README directs the edit to `skills/openspec-explore/SKILL.md`, states that the two
  vendored copies are generated and must not be edited directly, and names both the regeneration and
  the verification command
