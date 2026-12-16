# archive-and-deploy delta — artifact-shape tolerance and the no-rewrite guarantee

## ADDED Requirements

### Requirement: The archive gates are artifact-shape agnostic and rewrite nothing

The archive flow SHALL gate on exactly three conditions — every `tasks.md` checkbox checked, a passing
`npx -y openspec validate <change-id> --strict`, and the interactive review-clean confirmation at the
resolved `review.minSeverity` — and SHALL NOT add any artifact-presence gate. In particular the
absence of `design.md`, `TLDR.md`, `brainstorm.md`, `analysis.md`, or `effort.md` SHALL NOT refuse,
warn about, or delay an archive: under the compact artifact contract `design.md` is conditional and
`TLDR.md` is never created.

The flow SHALL be equally tolerant in the other direction. A change folder created under the older
contract — carrying `TLDR.md`, a multi-line `effort.md`, or a `design.md` written for mechanical work
— SHALL archive unchanged. The archive flow SHALL NOT rewrite, compact, trim, reformat, or delete any
artifact of the change it is archiving, and SHALL NOT rewrite any artifact already under
`openspec/changes/archive/`. Its only writes remain the folder move, the delta-spec sync into
`openspec/specs/`, and `<archive-location>/stages/archive.json`.

#### Scenario: A compact change with no design.md archives normally

- **WHEN** a change whose folder contains `proposal.md`, `tasks.md`, and `specs/` but no `design.md`
  and no `TLDR.md` passes the tasks-complete, validation, and review-clean gates
- **THEN** the archive proceeds, no warning about a missing artifact is emitted, and the archive
  report and `stages/archive.json` are exactly what an equivalent change carrying `design.md` would
  produce

#### Scenario: A legacy change keeps its artifacts through the archive

- **WHEN** a change folder created under the older contract carries `TLDR.md` and a multi-line
  `effort.md` and passes all three gates
- **THEN** the archive moves the folder with those files intact, neither file is rewritten, trimmed,
  or deleted, and no artifact already under `openspec/changes/archive/` is modified
