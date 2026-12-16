# analyze Specification

## Purpose
TBD - created by archiving change 0006_01_analyze-writes-to-change-folder. Update Purpose after archive.

## Requirements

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

### Requirement: Analyze runs its investigation and doc write at opus.high via ptp-run-at-model

`/ptp:analyze` SHALL run its analysis work — input classification, routing, read-only investigation,
resolving-or-allocating the change folder, and writing the analysis doc — through the
`ptp-run-at-model` skill at a **resolved target** — `opus.high` by default, or the valid caller-side
`model:<model>.<effort>` override when one is present (see the "analyze honors the caller-side model:
override token" requirement) — in one foreground main run, rather than inline at whatever model and
effort the session happens to be set to. Root-cause investigation is judgment-carrying work whose
output `/ptp:plan` consumes without re-deriving it, so it SHALL NOT be left at the session's model.

That dispatch SHALL be carried as an **imperative step of `skills/ptp-analyze/SKILL.md`**, the owning
skill `commands/analyze.md` invokes, and SHALL NOT be carried by `commands/analyze.md` itself.
`commands/analyze.md` is an *ordinary* command in the `prompt-compaction` sense — an owning skill
exists for it — so it is bound to exactly the `## Arguments`, `## Owner`, `## Report` sections and
SHALL restate no model-dispatch policy; a non-normative `argument-hint` or `## Arguments` pointer that
names the owning skill without restating the token grammar or any dispatch policy does not violate
this. The owning skill's body executes in the outer session when the command invokes it, which is what
lets the token parse, the branch guard, and the `ptp-run-at-model` invocation all happen outside any
spawned run. A statement that merely *names* the target without instructing the reader to invoke
`ptp-run-at-model` SHALL NOT satisfy this requirement.

The `ptp-branch-guard` preamble SHALL run in the **outer session** before any main work starts. Its
only outer-session predecessor SHALL be the cheap, read-only `model:` parse-and-strip step (see the
"analyze honors the caller-side model: override token" requirement), which runs first and can itself
STOP on an invalid or duplicate token; apart from that step the branch guard remains `/ptp:analyze`'s
outer-session precondition. The command allocates no change id in the outer session (its branch name
is derived from a ≤5-kebab-word summary of the subject per `ptp-branch-guard` *Branch naming* case 3,
not from an id) and asks the user nothing.

Change-folder resolution-or-allocation via `ptp-change-selector` §4, `<subject-slug>` derivation,
folder creation, and the analysis-doc write SHALL all execute **inside** the main run, which SHALL
receive the **token-stripped** subject text (the raw subject with any valid `model:` override
removed). The main run's own `ptp-branch-guard` check SHALL be a no-op and SHALL NOT launch
`ptp-branch-prep`; `skills/ptp-analyze/SKILL.md` SHALL state this.

The outer session SHALL relay the main run's terminal result per `ptp-run-at-model`'s *Result relay*,
keeping `completed`, `refused`, and `needs-human-action` distinguishable.

The investigation methodology, the analysis-doc schema, the target path and filename-collision rule,
the hard rules, and the STOP-and-recommend contract SHALL be unchanged — only the executing context
and the resolved target move. `skills/ptp-run-at-model/SKILL.md`'s representative *Which commands use
this skill* table SHALL list `analyze` in its `opus.high` row, and that file's *Spawn-site audit*
table — whose `opus.high` row is taken from the site **files** themselves and names every one of them
"in full" — SHALL name `ptp-analyze` in that row's `skills/` half, because the file that names the
target is `skills/ptp-analyze/SKILL.md`. That is what keeps the enumeration true
once `/ptp:analyze` becomes an `opus.high` spawn site.

#### Scenario: Analyze runs at opus.high regardless of the session model

- **WHEN** the user runs `/ptp:analyze "<subject>"` while the session is on a different model or effort
- **THEN** the investigation and the analysis-doc write run in one foreground `opus.high` main run, and
  the user is not prompted to switch the session model

#### Scenario: The dispatch is wired in the owning skill, not the command file

- **WHEN** a reader looks for the instruction that invokes `ptp-run-at-model` for `/ptp:analyze`
- **THEN** it is an imperative section of `skills/ptp-analyze/SKILL.md`, and `commands/analyze.md`
  still carries only `## Arguments`, `## Owner`, and `## Report`, naming exactly one owning skill and
  restating no model-dispatch policy (a non-normative `argument-hint` or `## Arguments` pointer to the
  owning skill is permitted)

#### Scenario: The model: parse is the only outer-session precondition ahead of the branch guard

- **WHEN** `/ptp:analyze "<subject>"` runs while HEAD is on the base branch
- **THEN** the outer session first parses and strips any `model:` override token, then cuts the feature
  branch via `ptp-branch-guard` (deriving the name from a ≤5-kebab-word summary of the subject and
  launching the `ptp-branch-prep` workflow), then immediately hands the work to `ptp-run-at-model` at
  the resolved target, allocating no change id and evaluating no other precondition in the outer session

#### Scenario: Change-folder resolution and allocation happen inside the main run

- **WHEN** the main run has completed its investigation and must decide whether an active change's
  scope overlaps the subject
- **THEN** that judgment, any `ptp-change-selector` §4 allocation, the folder creation, and the doc
  write all happen inside the main run — which received the token-stripped subject text — and no change
  folder is created in the outer session before the main work starts

#### Scenario: The main run's own branch guard is a no-op

- **WHEN** the `ptp-analyze` skill's investigation-and-write work runs as the main run spawned for
  `/ptp:analyze`
- **THEN** its own `ptp-branch-guard` check is a no-op because HEAD is already on the feature branch,
  and it does not attempt to launch the `ptp-branch-prep` workflow

#### Scenario: An inconclusive analysis is relayed as completed, not refused

- **WHEN** the investigation ends without a firm conclusion and the doc's *Recommended next step* reads
  "Needs more info: <what>"
- **THEN** the outer session relays the main run's own terminal state — `completed` — and surfaces the
  recommendation, rather than re-deriving a refusal from the doc's confidence section

#### Scenario: A refusal is never reported as success

- **WHEN** the main run returns a `refused` or `needs-human-action` terminal state
- **THEN** the outer session surfaces that state and its reason (and, for `needs-human-action`, the
  exact follow-up command) instead of reporting a successful analysis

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
