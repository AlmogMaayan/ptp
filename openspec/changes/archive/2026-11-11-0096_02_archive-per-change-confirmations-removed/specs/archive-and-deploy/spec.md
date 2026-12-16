## RENAMED Requirements

- FROM: `### Requirement: Phase A's review-clean confirmation consults the resolved review.minSeverity`
- TO: `### Requirement: Phase A prints the resolved review.minSeverity in archive's review-assumed-clean notice`

## REMOVED Requirements

### Requirement: Archive-convergence gate — deploy runs only if every change archived

**Reason**: Its withheld-confirmation failure mode is unreachable.

**Migration**: See *Archive-convergence gate — deploy runs only if every change passed its gates*.

## ADDED Requirements

### Requirement: Archive-convergence gate — deploy runs only if every change passed its gates

The command SHALL run the deploy phase only if every resolved change archived.  A change fails to converge when its outer tasks-complete or validation check fails, before its subagent is spawned, or when its archive subagent returns `refused`.  Either failure SHALL STOP the command before the deploy phase, naming the blocking change and its gate, with no partial deploy.

#### Scenario: all archives succeed, deploy proceeds

- **WHEN** every resolved change reaches the `completed` archive terminal state
- **THEN** the command proceeds into the deploy phase

#### Scenario: an archive refusal stops the command before deploy and names the blocking change

- **WHEN** any resolved change's archive subagent returns a `refused` terminal state
- **THEN** the command STOPs before the deploy phase, names the change and the gate it failed, and
  does NOT deploy

## MODIFIED Requirements

### Requirement: Each resolved change is archived through the existing archive gates in story order

The command SHALL archive each resolved change through the existing `/ptp:archive` gates
(tasks-complete and validation-passes), in `(epic, story)` ascending
order, without weakening, reordering, or removing any gate. For each change, the outer session SHALL
print `/ptp:archive`'s two notices before that change's archive subagent is spawned, and SHALL ask
no confirmation question. The non-interactive archive operation SHALL
run via `ptp-run-at-model` at `sonnet.medium`, one blocking foreground subagent per change in
sequence (never a parallel fan-out), and SHALL re-enforce tasks-complete and validation as hard
refusals inside the subagent.

#### Scenario: changes are archived in story order through the unweakened gates

- **WHEN** the selector resolves to multiple changes
- **THEN** the command archives each resolved change in `(epic, story)` ascending order through the
  existing archive gates, one blocking `ptp-run-at-model` subagent at `sonnet.medium` per change in
  sequence, with no gate weakened, reordered, or removed

#### Scenario: interactive confirmations stay in the outer session

- **WHEN** a resolved change is about to be archived
- **THEN** the outer session prints both notices and asks no question before the archive subagent
  is spawned, and the spawned subagent runs only the
  non-interactive archive operation (re-enforcing tasks-complete and validation as hard refusals)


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
- **WHEN** a resolved change has unchecked tasks or fails `npx -y openspec validate <c> --strict`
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

### Requirement: The archive flow records an archive stage record after a successful archive

The `/ptp:archive` flow SHALL write an `archive` stage record after a successful archive — and therefore
Phase A of `skills/ptp-archive-and-deploy/SKILL.md`, which **is** that flow and SHALL NOT diverge from it,
SHALL do the same. After the archive operation reports success and before
its report, the flow SHALL write the `archive` stage record into the **archived** change folder as
`<archive-location>/stages/archive.json`, per the stage-records capability: `kind: "archive"`,
`terminalState: "archived"`, an ISO-8601 UTC `timestamp`, and — when known — `archivedTo` and
`specsSynced` (defined by outcome per the `stage-records` capability: `true` when delta specs were
synchronized into the main specs, `false` when none were — the CLI's `--skip-specs` case, and the
manual-fallback path with no deltas to sync). The archive location SHALL be
taken from the archive operation's own report, falling back to
`openspec/changes/archive/<YYYY-MM-DD>-<change-id>`.

This write SHALL be the last action of the archive step **before its report**, and SHALL NOT be a gate: if the location cannot be
resolved or the write fails, the flow SHALL report that and continue, the archive's terminal state
remaining successful. The record SHALL NEVER be written to the pre-move change folder, so a refused
archive leaves no record.

`/ptp:archive-force` SHALL write the record on the same post-success terms; the record SHALL NOT carry any
marker distinguishing a force-archive.

#### Scenario: A successful archive leaves an archive stage record

- **WHEN** a resolved change passes the archive gates and `npx -y openspec archive <change-id> --yes`
  succeeds
- **THEN** `<archive-location>/stages/archive.json` is written with `kind: "archive"`,
  `terminalState: "archived"`, a timestamp, and the specs-synced fact when known

#### Scenario: A refused archive writes no record

- **WHEN** the archive subagent's re-enforced tasks-complete or validation gate refuses, or the outer
  tasks-complete or validation check stops the change before the spawn
- **THEN** no `stages/archive.json` is written anywhere — in particular not into the still-active change
  folder

#### Scenario: A record-write failure does not affect the archive or the convergence gate

- **WHEN** the archive succeeds but the archive-location resolution or the record write fails
- **THEN** the failure is reported, the change is still reported as archived, and the
  archive-convergence gate — which keys on the archive subagent's terminal state, never on the record —
  is unaffected

### Requirement: No archive or deploy gate reads a stage record

No archive or deploy gate SHALL read any stage record.

*(The archive carry-along of `stages/` and the rule that stage records do not affect
`npx -y openspec validate <change-id> --strict` are owned by the `stage-records` capability. They are not
restated here; this requirement governs only the archive and deploy **gates**.)* The tasks-complete gate, the validation gate,
the archive-convergence gate, the outer abort-preconditions, and the
never-self-approve rule SHALL all be entirely unchanged by the existence of stage records — in particular,
a `stages/code.json` or `stages/apply.json` SHALL NOT substitute for the tasks-complete gate, and the
review-assumed-clean notice SHALL NOT read one.

#### Scenario: Stage records soften no archive gate

- **WHEN** a change carries a `converged` `stages/code.json` and a `completed` `stages/apply.json` but
  still has unchecked tasks or fails validation
- **THEN** the archive gates refuse exactly as they do today, no stage record having been consulted

### Requirement: The archive gates are artifact-shape agnostic and rewrite nothing

The archive flow SHALL gate on exactly two conditions — every `tasks.md` checkbox checked and a passing
`npx -y openspec validate <change-id> --strict` — and SHALL NOT add any artifact-presence gate or any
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

### Requirement: The archive family closes an epic container after its stories

`/ptp:archive` SHALL end each invocation with one closing step, run in the outer session after its story loop ends, whether that loop finished or stopped at a blocker.  `/ptp:archive-force` SHALL run the same step after its per-change work, and `/ptp:archive-and-deploy` SHALL run it at the end of Phase A, including a Phase A stopped at a blocker, before the archive-convergence gate.  A container SHALL never be a story target.

The step SHALL check every epic with a story this run archived, and every epic the selector covers that has a container and no active story.  For each checked epic that has a container, the step SHALL:

- keep the container when any folder of that epic with a story path other than exactly `00` remains under `openspec/changes/`;
- keep both and report them when the epic has two container folders;
- otherwise move the container, unchanged, to `openspec/epics_00/<YYYY-MM-DD>-<container-id>`, creating `openspec/epics_00/` when missing;
- fail that epic and leave the container in place when the target already exists.

The move SHALL be one rename that never nests the source inside an existing directory.  It SHALL run no spec sync and no `openspec archive` or `openspec validate`, and SHALL write no `stages/archive.json`.

The report SHALL carry one line per checked container: its target, or why it stayed or failed.  A failed move SHALL NOT undo an archived story, and SHALL NOT affect the archive-convergence gate, which keys only on story terminal states.

`/ptp:archive` SHALL ask no question.  Its non-blocking action summary notice SHALL list the planned container moves.  `/ptp:archive-force` SHALL name lone-container epics in its non-blocking scope line.

#### Scenario: The last story's archive closes the epic

- **WHEN** `/ptp:archive epic:0083` archives `0083_01_a` and `0083_02_b`, and `0083_00_x` exists
- **THEN** `0083_00_x` moves unchanged to `openspec/epics_00/<today>-0083_00_x`, and the report names that target

#### Scenario: An active story keeps the container

- **WHEN** `/ptp:archive epic:0083 story:01` archives `0083_01_a` while `0083_02_b` is still active
- **THEN** `0083_00_x` stays, and the report names `0083_02_b` as the reason

#### Scenario: A refused story keeps the container

- **WHEN** `/ptp:archive epic:0083` refuses `0083_02_b` on unchecked tasks
- **THEN** `0083_00_x` stays in `openspec/changes/`

#### Scenario: An existing target fails clearly

- **WHEN** the closing step would move `0083_00_x` and `openspec/epics_00/<today>-0083_00_x` already exists
- **THEN** `0083_00_x` stays, nothing is nested or overwritten, and the report names the existing target

#### Scenario: A failed move does not block the deploy

- **WHEN** `/ptp:archive-and-deploy epic:0083` archives every story and the container move fails
- **THEN** the archived stories stay archived, the failure is reported, and Phase B runs

#### Scenario: No archive stage record for a container

- **WHEN** a container is moved to `openspec/epics_00/`
- **THEN** no `stages/archive.json` is written into it, and any existing `stages/` markers move with it unchanged
