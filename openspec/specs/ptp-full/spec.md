# ptp-full Specification

## Purpose
TBD - created by archiving change 0068_03_full-consumes-prompt-md. Update Purpose after archive.

## Requirements

### Requirement: `/ptp:full` consumes an existing `prompt.md` as the request

The `ptp-full` skill SHALL, when `/ptp:full-plan`'s argument resolves to an existing `openspec/changes/<id>/`
folder that contains `prompt.md` and holds neither `brainstorm.md` nor `proposal.md`, materialize
`prompt.md`'s content into `openspec/changes/<id>/brainstorm.md` (verbatim, prefixed with a one-line
provenance comment) before invoking `ptp:plan-multiple` with the same change id, unchanged from
today's behavior otherwise. Under `/ptp:full` the same Phase A step 0 runs after Phase 0, so it writes
nothing whenever Phase 0 produced `brainstorm.md`; Phase 0 instead reads `prompt.md` as context. No
other producer command is changed by this requirement.

#### Scenario: A prompt-only folder is used as the request

- **WHEN** `/ptp:full-plan 0042_01_my-change` is invoked and that folder contains `prompt.md` but no
  `brainstorm.md` or `proposal.md`
- **THEN** `openspec/changes/0042_01_my-change/brainstorm.md` is created from `prompt.md`'s content
  before `ptp:plan-multiple` is invoked with the id `0042_01_my-change`

#### Scenario: Under /ptp:full the brainstorm phase supersedes the copy

- **WHEN** `/ptp:full 0042_01_my-change` is invoked and that folder contains only `prompt.md`
- **THEN** Phase 0 writes a reviewed `brainstorm.md` and no verbatim copy is made

### Requirement: Existing planning artifacts take precedence over `prompt.md`

`ptp-full` SHALL leave `prompt.md` unread and proceed exactly as it does today whenever the resolved
folder already holds `brainstorm.md` or `proposal.md`.

#### Scenario: A previously planned folder is unaffected

- **WHEN** `/ptp:full 0042_01_my-change` is invoked and that folder already contains `proposal.md`
- **THEN** no file is written by this check and `prompt.md`, if present, is not consulted

### Requirement: `/ptp:full` plans an epic container's slices into its epic

When `/ptp:full` or `/ptp:full-plan` is given a bare epic container id, the `prompt.md` check SHALL read and write inside the container.  The command SHALL then invoke `ptp:plan-multiple` with the container id.

The slice set SHALL be the story ids that `ptp:plan-multiple` reports.  The container SHALL NOT be plan-reviewed, applied, or handed to the apply phase.

For a legacy story id holding `prompt.md`, the check SHALL behave as before.

#### Scenario: A prompt-only container is planned as an epic

- **WHEN** `/ptp:full-plan 0091_00_add-export` is invoked and the container holds only `prompt.md`
- **THEN** `0091_00_add-export/brainstorm.md` is materialized from it, `ptp:plan-multiple 0091_00_add-export` plans `0091_01_*` onward, and only those story ids are plan-reviewed

#### Scenario: /ptp:full plans a container after brainstorming it

- **WHEN** `/ptp:full 0091_00_add-export` is invoked and the container holds only `prompt.md`
- **THEN** Phase 0 writes `0091_00_add-export/brainstorm.md`, `ptp:plan-multiple 0091_00_add-export` plans `0091_01_*` onward, and only those story ids are plan-reviewed and applied

### Requirement: `/ptp:full` runs a brainstorm phase before the plan phase

Under `/ptp:full`, `ptp-full` SHALL run a Phase 0 before Phase A.  Phase 0 SHALL run the `ptp-brainstorm-full` flow once for the whole change, never once per slice.

`ptp-full`'s outer session SHALL supply that flow's inputs.  The `request` SHALL be the stripped free text, or empty for an id.  The change id SHALL be the given id, or a fresh container id allocated per `ptp-change-selector`.  `codex.mode` SHALL be the one up-front resolution.  `target` and `review-target` SHALL be resolved as for `/ptp:brainstorm-full`, and `/ptp:full` SHALL NOT parse a `model:` token.

A fresh container id SHALL be allocated before the branch guard runs.  When Phase 0 ran, Phase A SHALL hand `ptp:plan-multiple` Phase 0's change id instead of the free text.

`/ptp:full-plan` SHALL NOT run Phase 0.  Phase A step 0 SHALL stay unchanged.

#### Scenario: A fresh request is brainstormed into a container and then planned from it

- **WHEN** `/ptp:full "add export"` runs and the next epic is `0091`
- **THEN** Phase 0 brainstorms into `0091_00_<desc>/brainstorm.md` and review-converges it
- **AND** `ptp:plan-multiple` receives `0091_00_<desc>`, not the request text

#### Scenario: The configured brainstorm model is honored

- **WHEN** `models.brainstorm` resolves to `sonnet.high`
- **THEN** both Phase 0 runs use `sonnet.high`

#### Scenario: full-plan runs no brainstorm phase

- **WHEN** `/ptp:full-plan "add export"` runs
- **THEN** no Phase 0 runs and Phase A behaves as before this change

#### Scenario: An unset entry scores only the brainstorm run

- **WHEN** no valid `models.brainstorm` entry is set and the request scores `sonnet.high`
- **THEN** Phase 0 brainstorms at `sonnet.high` and reviews at `opus.high`

### Requirement: Phase 0 is skipped when a planning artifact already exists

Phase 0 SHALL be skipped when the resolved folder or its epic container already holds `brainstorm.md` or `proposal.md`.  A skipped Phase 0 SHALL proceed to Phase A, with gate status `skipped`.  The check SHALL use file presence only.

#### Scenario: A re-run never re-brainstorms

- **WHEN** `/ptp:full 0091_00_add-export` runs and the container already holds `brainstorm.md`
- **THEN** Phase 0 is skipped and Phase A starts

#### Scenario: A prompt-only folder is brainstormed with its prompt as context

- **WHEN** `/ptp:full 0091_00_add-export` runs and the container holds only `prompt.md`
- **THEN** Phase 0 runs with an empty `request` and reads `prompt.md` as context
- **AND** Phase A step 0 writes nothing, because `brainstorm.md` now exists

### Requirement: A brainstorm-convergence gate blocks the plan phase

After Phase 0, `ptp-full` SHALL enter Phase A only when Phase 0 ended in `BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, or a size halt: `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET EXCEEDED`.  This gate SHALL read no configuration key.

Any other outcome SHALL STOP the run before Phase A, and Phase B SHALL NOT be entered.  That includes `ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`, the brainstorm-gate STOP, and a refused or failed run.

#### Scenario: A capped brainstorm review stops the run

- **WHEN** Phase 0 ends in `PHASE 2 ITERATION CAP REACHED`
- **THEN** `ptp:plan-multiple` is not invoked and no code is applied

#### Scenario: A mode-skipped reviewer is converged

- **WHEN** Phase 0 ends in `PHASE 1 DONE — CODEX SKIPPED (mode=off)`
- **THEN** the gate passes and Phase A starts

#### Scenario: A size halt continues whatever the re-cut key says

- **WHEN** Phase 0 ends in `ARTIFACT BUDGET EXCEEDED` and `review.autoRecutOnBudgetExceeded` is `false`
- **THEN** Phase A starts

#### Scenario: Continuing does not open the apply phase

- **WHEN** Phase 0 ended in a size halt and a slice's plan review ends in `ITERATION CAP REACHED`
- **THEN** the plan-convergence gate STOPs the run and no code is applied

### Requirement: `/ptp:full` forwards the scout token

`commands/full.md` SHALL parse and strip `scout:on|off` beside `fast:` and `parallel:`, before the branch guard, per the scout gate section of `scout-prestep.md`.  An invalid or duplicated token SHALL refuse before any work.  An absent token SHALL resolve the layered `brainstorm.scout` key, default `off`, and SHALL never STOP.  When an inline caller supplies no `scout` input, `ptp-full` SHALL resolve the key the same way.

The resolved value SHALL go to Phase 0.  A given token SHALL be re-appended to the text Phase A hands `ptp:plan-multiple`.

#### Scenario: One token reaches both phases

- **WHEN** `/ptp:full "add export" scout:on` runs
- **THEN** Phase 0 runs the scout pre-step
- **AND** `ptp:plan-multiple` receives `scout:on` in its argument text

#### Scenario: A bad scout token refuses

- **WHEN** the argument text carries `scout:yes`
- **THEN** the command refuses before the branch guard and before Phase 0

### Requirement: The terminal report carries a Phase 0 section

Every terminal report after the Phase 0 decision SHALL render a Phase 0 section before the plan-phase summary.  It SHALL name the brainstorm path, the gate status (`passed`, `continued`, `STOP` or `skipped`), and Phase 0's terminal state verbatim.  It SHALL render Phase 0's review tally in the shared tally format.

On the brainstorm-gate STOP the tally SHALL be the line `Review tally: unknown`.  A skipped Phase 0 SHALL render no tally.

A brainstorm-convergence STOP report SHALL state that Phases A and B were not entered.  It SHALL relay brainstorm-full's next-step recommendation.  When `brainstorm.md` exists, it SHALL say to converge with `/ptp:review-brainstorm-full <id>` first, because a re-run skips Phase 0.

#### Scenario: A stopped run explains how to resume

- **WHEN** Phase 0 ends in `ITERATION CAP REACHED` for `0091_00_add-export`
- **THEN** the report shows the Phase 0 section with its tally
- **AND** it recommends `/ptp:review-brainstorm-full 0091_00_add-export` before re-running `/ptp:full`

### Requirement: A size-halted brainstorm hands its open findings to Phase A

When Phase 0 ended in a size halt, Phase A SHALL invoke `ptp:plan-multiple` with the change id it passes after a green Phase 0, and SHALL pass Phase 0's open findings through that command's open-findings input.

Every slice of the first decomposition SHALL start with those findings as its kept findings.

An empty or missing findings list SHALL pass no such input and SHALL NOT stop the run.

#### Scenario: The brainstorm is split with its findings

- **WHEN** Phase 0 ends in `PHASE 2 ARTIFACT BUDGET EXCEEDED` for `0091_00_add-export` with two open findings
- **THEN** `ptp:plan-multiple` receives `0091_00_add-export` and both findings

#### Scenario: One unit of work is planned as one change

- **WHEN** Phase 0 ends in a size halt and `ptp:plan-multiple` falls back to one change
- **THEN** that one change is plan-reviewed like any other slice

#### Scenario: A later re-cut still gets the findings

- **WHEN** Phase 0 ended in a size halt with open findings, and a slice is re-cut in the same run
- **THEN** the re-cut receives the brainstorm's open findings, and its report entry names Phase 0's change id as their source

### Requirement: The Phase 0 section explains a size halt

When a size halt let the run continue, the Phase 0 section SHALL show the gate status `continued` and list Phase 0's open findings.  An empty list SHALL render `Open findings: none`, and a missing one `Open findings: unknown`.

On `ARTIFACT BUDGET EXCEEDED` the section SHALL print `Second reviewer never ran: Phase 1 halted on the artifact budget.`

On `continued` the report SHALL NOT relay brainstorm-full's next-step recommendation.

#### Scenario: The main reviewer halted on size

- **WHEN** Phase 0 ends in `ARTIFACT BUDGET EXCEEDED` with one open finding and the run then completes
- **THEN** the report shows `continued`, that finding, and the second-reviewer line

#### Scenario: No findings list came back

- **WHEN** Phase 0 ends in a size halt and its outcome carries no findings list
- **THEN** Phase A starts and the section shows `Open findings: unknown`
