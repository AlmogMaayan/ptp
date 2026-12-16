## REMOVED Requirements

### Requirement: Analysis doc is written into the appropriate change folder

**Reason**: Stale; the skill always allocates a fresh epic, now as the epic container.

**Migration**: Replaced by the requirement below.  Existing analysis docs stay where they are.

## ADDED Requirements

### Requirement: Analysis doc is written into a fresh epic container

The `/ptp:analyze` command SHALL write its analysis document as `analysis.md` into a freshly
allocated epic container `openspec/changes/XXXX_00_<subject-slug>/`. It SHALL allocate that epic via `ptp-change-selector` §4 on every
invocation and SHALL NOT route onto an existing change, whatever the scope overlap. It SHALL create no
story folder. The command SHALL continue to write exactly one file (the analysis doc) and SHALL NOT
write any proposal, design doc, tasks file, or spec delta.

#### Scenario: A fresh container houses the analysis

- **WHEN** `/ptp:analyze "<subject>"` runs
- **THEN** the skill allocates a fresh epic via `ptp-change-selector` §4, creates
  `openspec/changes/XXXX_00_<subject-slug>/` containing only `analysis.md`, and creates no
  `XXXX_01_*` folder

#### Scenario: An overlapping active change is not reused

- **WHEN** `/ptp:analyze "<subject>"` runs and an active change's scope overlaps the subject
- **THEN** the analysis still goes into a freshly allocated container, and the overlapping change's
  folder is not touched

## MODIFIED Requirements

### Requirement: Hard rules permit a doc-only change-folder write and §4 allocation

`skills/ptp-analyze/SKILL.md` SHALL state the hard rules; `commands/analyze.md`, an ordinary command,
SHALL restate none and SHALL NOT contradict them. They SHALL be: only the analysis doc may be written, into the
freshly allocated epic container, and an epic may be allocated only via `ptp-change-selector` §4 and
only to house that doc. The command SHALL remain read-only on source, SHALL NOT apply a fix, and SHALL
recommend (not perform) the next ptp step.

#### Scenario: Command and skill hard rules agree

- **WHEN** a reader compares `commands/analyze.md` with the `## Hard rules` of `skills/ptp-analyze/SKILL.md`
- **THEN** the command restates no hard rule and contradicts none, and the skill states: the analysis doc is written only into a freshly allocated
  epic container, epic allocation happens only via `ptp-change-selector` §4, and writing a
  proposal/design/tasks/spec-delta and modifying any source file stay forbidden

#### Scenario: Analyze remains read-only on source and never fixes

- **WHEN** `/ptp:analyze` runs, even when the subject is phrased as a fix request
- **THEN** no source file is created, edited, or deleted, no fix is applied, and the command stops
  after writing the analysis doc and recommends the next ptp step

### Requirement: Analyze is a sanctioned limited producer in ptp-change-selector

`skills/ptp-change-selector/SKILL.md` SHALL list `/ptp:analyze` as a producer that may allocate an
epic, in both the §4 per-producer usage list and the §5 Role A producer list. The listing SHALL note
that `/ptp:analyze` is a limited producer: on every invocation it allocates an epic container
`XXXX_00_<subject-slug>` only to house an analysis doc.

#### Scenario: Selector skill documents analyze as a producer

- **WHEN** a reader consults `ptp-change-selector` §4 and §5 to learn which commands may allocate an
  epic
- **THEN** `/ptp:analyze` appears in both, annotated as an analysis-doc-only producer that always
  allocates a fresh epic container
