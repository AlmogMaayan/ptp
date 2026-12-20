## ADDED Requirements

### Requirement: The archive validation gate tolerates only the long-requirement warning

The archive validation gate SHALL run `npx -y openspec validate <change-id> --strict`. It SHALL pass when that run passes, or when the run reports at least one finding and every finding is a WARNING whose message contains `Requirement text is very long (>500 characters)`. Any error, or any other warning, SHALL refuse. `commands/archive.md` step 3 SHALL own this rule, and that file's other steps and the two chained archive skills SHALL cite it.

#### Scenario: Only the long-requirement warning archives the change and names it

- **GIVEN** a change with every task checked
- **AND** its strict run reports only `ADDED "X": Requirement text is very long (>500 characters)…`
- **WHEN** `/ptp:archive` runs
- **THEN** the step-3 check and the step-6 subagent both pass the gate, and the change is archived
- **AND** the report carries one line for that change naming requirement `X` and the tolerated warning

#### Scenario: Another warning beside it still refuses

- **WHEN** the strict run reports the long-requirement warning and a `must contain SHALL or MUST` warning
- **THEN** the gate refuses and the change is not archived

#### Scenario: An error still refuses

- **WHEN** the strict run reports any `ERROR` finding
- **THEN** the gate refuses, whatever warnings come with it

#### Scenario: The tasks-complete gate is unaffected

- **WHEN** a change's only strict finding is the long-requirement warning but `tasks.md` has an unchecked task
- **THEN** the archive refuses on the tasks-complete gate

#### Scenario: A tolerated change does not block a chained flow

- **WHEN** `/ptp:archive-and-deploy` or `/ptp:archive-and-merge-to-master` reaches a change with every task checked whose only strict finding is the long-requirement warning
- **THEN** Phase A archives it and continues to the next change, and the archive-convergence gate counts it as archived

## MODIFIED Requirements

### Requirement: Phase A prints the resolved review.minSeverity in archive's review-assumed-clean notice

Phase A SHALL print `/ptp:archive`'s step-4 review-assumed-clean notice for each resolved change,
naming the resolved `review.minSeverity` and its layer, exactly as `/ptp:archive` does.  Phase A
SHALL NOT gate on review findings and SHALL ask no review-clean question.

The "Archive gates reused unweakened" hard rule SHALL name only the tasks-complete and
validation-passes gates, which stay absolute and unaffected by `review.minSeverity`.

The archive-convergence gate (deploy runs only if every resolved change archived — no partial
deploy), the outer abort-preconditions, and the never-self-approve rule SHALL be unchanged by this
requirement.

#### Scenario: A demoted High does not block Phase A

- **GIVEN** `review.minSeverity` is `critical`
- **AND** a resolved change with completed tasks, passing validation, and one unresolved **High**
  review finding
- **WHEN** `/ptp:archive-and-deploy` reaches that change in Phase A
- **THEN** the notice names the resolved threshold and the layer it resolved from
- **AND** Phase A asks no question and spawns that change's archive subagent

#### Scenario: The non-severity gates and the convergence gate are unaffected

- **GIVEN** any resolved `review.minSeverity` value
- **WHEN** a resolved change has unchecked tasks or fails the archive validation gate
- **THEN** Phase A stops the whole command in the outer session before any subagent is spawned,
  naming the blocking change and the gate it failed
- **AND** no deploy runs

#### Scenario: The archive-convergence gate still blocks a partial deploy

- **GIVEN** any resolved `review.minSeverity` value
- **AND** a multi-change selector in which one resolved change fails to archive while the others
  archive successfully
- **WHEN** Phase A finishes
- **THEN** the archive-convergence gate refuses to proceed to the deploy phase, exactly as it does
  today
- **AND** no deploy runs for any change, regardless of the resolved threshold

### Requirement: The archive gates are artifact-shape agnostic and rewrite nothing

The archive flow SHALL gate on exactly two conditions — every `tasks.md` checkbox checked and a passing
archive validation gate — and SHALL NOT add any artifact-presence gate or any
review-finding gate. In particular the
absence of `design.md`, `tldr.md`, `brainstorm.md`, `analysis.md`, or `effort.md` SHALL NOT refuse,
warn about, or delay an archive: under the compact artifact contract `design.md` is conditional and
a missing `tldr.md` is only an advisory.

The flow SHALL be equally tolerant in the other direction. A change folder created under the older
contract — carrying `TLDR.md`, a multi-line `effort.md`, or a `design.md` written for mechanical work
— SHALL archive unchanged. The archive flow SHALL NOT rewrite, compact, trim, reformat, or delete any
artifact of the change it is archiving, and SHALL NOT rewrite any artifact already under
`openspec/changes/archive/`. Its only writes remain the folder move, the delta-spec sync into
`openspec/specs/`, `<archive-location>/stages/archive.json`, and the closing step's unchanged move of
an epic container into `openspec/epics_00/`.

#### Scenario: A compact change with no design.md archives normally

- **WHEN** a change whose folder contains `proposal.md`, `tasks.md`, and `specs/` but no `design.md`
  and no `tldr.md` passes the tasks-complete and validation gates
- **THEN** the archive proceeds, no warning about a missing artifact is emitted, and the archive
  report and `stages/archive.json` are exactly what an equivalent change carrying `design.md` would
  produce

#### Scenario: A legacy change keeps its artifacts through the archive

- **WHEN** a change folder created under the older contract carries `TLDR.md` and a multi-line
  `effort.md` and passes both gates
- **THEN** the archive moves the folder with those files intact, neither file is rewritten, trimmed,
  or deleted, and no artifact already under `openspec/changes/archive/` is modified
