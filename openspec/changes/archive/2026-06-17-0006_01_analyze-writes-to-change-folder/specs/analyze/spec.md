# analyze Specification

## ADDED Requirements

### Requirement: Analysis doc is written into the appropriate change folder

The `/ptp:analyze` command SHALL write its analysis document into the appropriate
`openspec/changes/<change-id>/` folder as `YYYY-MM-DD-<subject>-analysis.md`, rather than into a
standalone `openspec/analysis/` folder. The command SHALL continue to write exactly one file (the
analysis doc) and SHALL NOT write any proposal, design doc, tasks file, or spec delta.

#### Scenario: A relevant active change exists

- **WHEN** `/ptp:analyze "<subject>"` runs and an active change under `openspec/changes/` (excluding
  `archive`) has scope that overlaps the subject
- **THEN** the analysis doc is written into that change's folder at
  `openspec/changes/<change-id>/YYYY-MM-DD-<subject>-analysis.md`, and no new epic is allocated

#### Scenario: No relevant active change exists

- **WHEN** `/ptp:analyze "<subject>"` runs and no active change is relevant to the subject
- **THEN** the skill allocates a fresh epic via `ptp-change-selector` §4, creates a minimal
  `openspec/changes/XXXX_01_<subject-slug>/` folder containing only the analysis doc, and writes the
  doc there

#### Scenario: Relevance is ambiguous

- **WHEN** it is unclear whether any active change is relevant to the subject
- **THEN** the skill allocates a fresh single-story change to house the analysis doc rather than
  filing it under a possibly-unrelated active change

#### Scenario: Filename collision within the change folder

- **WHEN** a `YYYY-MM-DD-<subject>-analysis.md` of the same name already exists in the target change
  folder
- **THEN** the skill appends a numeric suffix (`…-analysis-2.md`, `…-analysis-3.md`, …) rather than
  overwriting the prior analysis

### Requirement: Hard rules permit a doc-only change-folder write and §4 allocation

Both `commands/analyze.md` and `skills/ptp-analyze/SKILL.md` SHALL state mutually consistent hard
rules. The previous absolute prohibitions ("no `openspec/changes/` artifacts" and "no epic
allocation") SHALL be replaced by narrowed rules: only the analysis doc may be written under a change
folder, and an epic may be allocated only via `ptp-change-selector` §4 and only when no relevant
active change exists. The command SHALL remain read-only on source, SHALL NOT apply a fix, and SHALL
recommend (not perform) the next ptp step.

#### Scenario: Command and skill hard rules agree

- **WHEN** a reader compares the `## Hard rules` of `commands/analyze.md` with the hard rules of
  `skills/ptp-analyze/SKILL.md`
- **THEN** both permit writing the analysis doc under `openspec/changes/<change-id>/`, both permit
  epic allocation via `ptp-change-selector` §4 only when no relevant change exists, and both still
  forbid writing a proposal/design/tasks/spec-delta and forbid modifying any source file

#### Scenario: Analyze remains read-only on source and never fixes

- **WHEN** `/ptp:analyze` runs, even when the subject is phrased as a fix request
- **THEN** no source file is created, edited, or deleted, no fix is applied, and the command stops
  after writing the analysis doc and recommends the next ptp step

### Requirement: Analyze is a sanctioned limited producer in ptp-change-selector

`skills/ptp-change-selector/SKILL.md` SHALL list `/ptp:analyze` as a producer that may allocate an
epic, in both the §4 per-producer usage list and the §5 Role A producer list. The listing SHALL note
that `/ptp:analyze` is a limited producer: it allocates a `XXXX_01_<subject>` change only to house an
analysis doc, and only when no relevant active change exists.

#### Scenario: Selector skill documents analyze as a producer

- **WHEN** a reader consults `ptp-change-selector` §4 and §5 to learn which commands may allocate an
  epic
- **THEN** `/ptp:analyze` appears in both, annotated as an analysis-doc-only producer that allocates
  only when no relevant active change exists
