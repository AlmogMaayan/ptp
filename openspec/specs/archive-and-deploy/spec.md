# archive-and-deploy Specification

## Purpose
TBD - created by archiving change 0009_02_archive-and-deploy-command. Update Purpose after archive.

## Requirements

### Requirement: `/ptp:archive-and-deploy` resolves its selector via the shared grammar

The `/ptp:archive-and-deploy` command SHALL resolve its change argument through the shared
`ptp-change-selector` grammar as a set-capable consumer, accepting the `epic:all`, `epic:XXXX`, bare
id, and `story:NN` selector forms, and SHALL be registered as a set-capable consumer (Role B) in §5
of `skills/ptp-change-selector/SKILL.md`. When the selector resolves to more than one change, the
command SHALL operate on every resolved change in `(epic, story)` ascending order.

#### Scenario: epic:all selector resolves to all active changes

- **WHEN** `/ptp:archive-and-deploy epic:all` is invoked
- **THEN** the command resolves the selector through `ptp-change-selector` to all active changes
  across every epic in `(epic, story)` ascending order (legacy/unprefixed appended after) and treats
  that resolved set as the changes to archive

#### Scenario: epic:XXXX, bare id, and story:NN selectors resolve through the shared grammar

- **WHEN** `/ptp:archive-and-deploy` is invoked with `epic:XXXX`, a bare change id, or `story:NN`
- **THEN** the command resolves the selector through `ptp-change-selector` (using the resolved id(s),
  never the raw selector string) — `epic:XXXX` to every change in that epic in story order, a bare id
  to the single matching change, `story:NN` to the single unambiguous change with that story

#### Scenario: archive-and-deploy is registered as a set-capable consumer

- **WHEN** the §5 command-roles list in `skills/ptp-change-selector/SKILL.md` is read
- **THEN** `archive-and-deploy` appears in the Role B set-capable-consumers list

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

### Requirement: Deploy runs exactly once at the end on the current branch

After full archive convergence, the command SHALL run the deploy exactly once, on the current feature
branch, by reusing the `ptp-deploy` flow via `ptp-run-at-model` at `sonnet.medium`. The deploy SHALL
operate on the branch (not per change) and SHALL run inline at one nesting level: because nesting is
one level only, the wrapped `ptp-deploy` SHALL resolve its PR-stage and deploy-stage fix loops inline
and SHALL NOT spawn a nested fix subagent.

#### Scenario: deploy runs once regardless of how many changes were archived

- **WHEN** the selector resolved to several changes and all archived successfully
- **THEN** the command runs a single deploy on the current feature branch (not one deploy per change),
  reusing `ptp-deploy` via `ptp-run-at-model` at `sonnet.medium`

#### Scenario: deploy runs inline at one nesting level

- **WHEN** the deploy phase runs and `ptp-deploy` needs to resolve a PR-stage or deploy-stage fix loop
- **THEN** that fix work is resolved inline within the deploy subagent (no second nested spawn),
  keeping nesting at one level

### Requirement: Outer abort-preconditions — refuses on master/main, requires gh auth, does not cut a branch

Before any subagent is spawned, the command SHALL run its outer abort-preconditions in the outer
session: it SHALL refuse to run when HEAD is `master`/`main`, and SHALL STOP when `gh` is not
authenticated. A guaranteed abort SHALL NOT spawn a subagent. The command SHALL NOT cut a feature
branch — the documented `ptp-branch-guard` deploy exemption — and operates on the already-cut current
feature branch.

#### Scenario: stops when gh is not authenticated

- **WHEN** `/ptp:archive-and-deploy` is invoked while `gh` is not authenticated
- **THEN** the command STOPs in the outer session before spawning any subagent or archiving anything,
  with `gh auth login` guidance

#### Scenario: refuses on master/main

- **WHEN** `/ptp:archive-and-deploy` is invoked while HEAD is `master` or `main`
- **THEN** the command STOPs before archiving anything (nothing to deploy from the base branch) and
  does not cut a branch

#### Scenario: does not cut a branch on a feature branch

- **WHEN** `/ptp:archive-and-deploy` is invoked while HEAD is on a feature branch
- **THEN** the command operates on that existing feature branch and does not cut a new branch (deploy
  exemption per `ptp-branch-guard`)

### Requirement: Never self-approves a PR

The command SHALL NOT self-approve a PR and SHALL NOT `--admin`-bypass a required approval. A required,
unmet approval surfaced by the deploy phase SHALL be relayed as a needs-human-action state carrying the
reason, the PR URL, and the `/ptp:deploy-pr-approved` follow-up command.

#### Scenario: required approval surfaces as needs-human-action

- **WHEN** the deploy phase reaches a state where branch protection requires an approving review that
  is not present
- **THEN** the command relays a needs-human-action terminal state with the reason, the PR URL, and the
  exact follow-up command `/ptp:deploy-pr-approved`, and does NOT self-approve or `--admin`-bypass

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

### Requirement: Empty selector resolves as epic:all

When invoked with an empty selector, `/ptp:archive-and-deploy` SHALL resolve it exactly as `epic:all`, per the archive-family resolution in `ptp-change-selector`.  It SHALL ask no question about which change to archive.

#### Scenario: empty selector resolves as epic:all

- **WHEN** `/ptp:archive-and-deploy` is invoked with no selector
- **THEN** the command resolves the same changes and covered epics that `epic:all` resolves, in `(epic, story)` ascending order, and asks no question about which change to archive

#### Scenario: an empty selector still deploys only if every change archives

- **WHEN** `/ptp:archive-and-deploy` is invoked with no selector and one resolved change still has unchecked tasks
- **THEN** the story loop stops at that change, the container closing step runs, and the command does NOT deploy

### Requirement: Force-archive prints its scope and asks no question

`/ptp:archive-force` SHALL resolve an empty selector exactly as `epic:all`.  Before its first archive it SHALL print one scope line listing the resolved change ids and every covered epic that has a container and no active story.  The line SHALL be information only: the command SHALL NOT stop, ask or wait, for any selector.

#### Scenario: A bare force-archive runs without a question

- **WHEN** `/ptp:archive-force` runs with no argument, `0083_01_a` is active and `0090_00_x` is a lone container
- **THEN** it prints a scope line naming `0083_01_a` and epic `0090`, then force-archives `0083_01_a` and runs the closing step, with no question asked

#### Scenario: An explicit selector also prints the scope line

- **WHEN** `/ptp:archive-force epic:0083` runs
- **THEN** it prints the scope line for epic `0083`'s resolved ids and proceeds without waiting

### Requirement: Archive-convergence gate — deploy runs only if every change passed its gates

The command SHALL run the deploy phase only if every resolved change archived.  A change fails to converge when its outer tasks-complete or validation check fails, before its subagent is spawned, or when its archive subagent returns `refused`.  Either failure SHALL STOP the command before the deploy phase, naming the blocking change and its gate, with no partial deploy.

#### Scenario: all archives succeed, deploy proceeds

- **WHEN** every resolved change reaches the `completed` archive terminal state
- **THEN** the command proceeds into the deploy phase

#### Scenario: an archive refusal stops the command before deploy and names the blocking change

- **WHEN** any resolved change's archive subagent returns a `refused` terminal state
- **THEN** the command STOPs before the deploy phase, names the change and the gate it failed, and
  does NOT deploy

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
