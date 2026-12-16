# openspec-skills Specification

## Purpose
TBD - created by archiving change 0057_05_compact-status-archive-docs-and-openspec-copies. Update Purpose after archive.
## Requirements
### Requirement: The OpenSpec skills instruct toward compact output and selective reads

The OpenSpec skills ptp distributes SHALL be written for the compact artifact contract.

`openspec-propose` SHALL close with a single result line naming the change and its path and the next
command, and SHALL NOT emit a multi-bullet artifact summary or reprint the full `openspec status`
table. It SHALL continue to derive which artifacts to create from the CLI's `applyRequires` and to
take artifact **content** rules from the CLI's `instructions` payload (`context`, `rules`, `template`,
`instruction`), so a schema that makes an artifact conditional simply stops producing it and the skill
never hard-codes the artifact set. It SHALL keep the guardrail that `context` and `rules` constrain the
author and are never copied into an artifact.

`openspec-explore` SHALL be concise by default. A diagram SHALL be produced only where it materially
clarifies a relationship prose cannot carry, rather than "liberally", and the skill SHALL NOT list
brevity among the things exploration need not do. Its exploratory stance (curious, non-prescriptive,
adaptive, grounded in the actual codebase), its OpenSpec-awareness behavior including the
insight-to-artifact capture table, and its prohibitions on implementing application code and on
auto-capturing insights SHALL be preserved unchanged — this is a verbosity contract, not a capability
change.

`openspec-apply-change` SHALL read the CLI's `contextFiles` selectively rather than reading every
listed file unconditionally: the specs and tasks entries first, the design entry only when the CLI
listed it and the file exists, and the proposal entry only when a task's intent is unclear. For a
schema other than `spec-driven` it SHALL read every listed file. The schema-agnostic rule that file
paths come from `contextFiles` and are never assumed SHALL be preserved, so the selectivity is an
ordering-and-necessity rule over what the CLI returned and never a hard-coded file list.

#### Scenario: A proposal run reports one result line

- **WHEN** `openspec-propose` finishes creating every artifact in `applyRequires`
- **THEN** it reports the change name, its path, and the next command in a single result line, and
  does not enumerate each artifact with a description or reprint the status table

#### Scenario: A change with no design.md applies without reading a design

- **WHEN** `openspec-apply-change` runs on a `spec-driven` change whose `contextFiles` list no design
  entry, or lists one whose file does not exist
- **THEN** it reads the specs and tasks entries, reads no design file, reads the proposal entry only if
  a task's intent is unclear, and proceeds to implementation without reporting a missing artifact

#### Scenario: Exploration stays concise and keeps its guardrails

- **WHEN** `openspec-explore` explores a question that prose can answer directly
- **THEN** it answers concisely without producing an ASCII diagram, and it still refuses to write
  application code and still offers rather than auto-captures any insight worth persisting

