# prd-authoring Specification — delta for 0019_01_prd-command-and-skill

## ADDED Requirements

### Requirement: prd command

The system SHALL provide a `/ptp:prd` command that authors an epic-scoped Product Requirements
Document co-located in the change folder (`openspec/changes/<id>/prd.md`, where `<id>` is the epic's
lowest-numbered story). The command SHALL be a thin entry point that runs the `ptp-branch-guard`
preamble before any file write (on `master` it SHALL derive a `ptp/<...>` branch and launch the
minimal `ptp-branch-prep` workflow; on a feature branch it SHALL be a no-op), then delegates selector
resolution, epic projection (an additive layer over the `ptp-change-selector` grammar, owned by
`ptp-prd`), and PRD authoring to the `ptp-prd` skill. The command SHALL be non-interactive (no
`AskUserQuestion`). The command SHALL NOT emit `proposal.md`, `design.md`, `tasks.md`, spec deltas,
or code, and SHALL recommend `/ptp:plan` as the next step. The command SHALL NOT modify the
`ptp-change-selector` grammar — the epic projection is an additive layer inside `ptp-prd`. The command
SHALL NOT create a standalone `openspec/prds/` folder.

#### Scenario: Happy path — author a PRD for a targeted epic

- **WHEN** the user runs `/ptp:prd <changeid | epic:XXXX | story:XX>` on a feature branch
- **THEN** the command runs the branch guard (no-op on a feature branch), resolves the selector,
  projects it to the target epic(s), and the `ptp-prd` skill writes `openspec/changes/<id>/prd.md`
  for each targeted epic (where `<id>` is the epic's lowest-numbered story), then recommends `/ptp:plan`

#### Scenario: Command writes a file, so the branch guard runs first

- **WHEN** `/ptp:prd` is invoked while HEAD is `master`
- **THEN** the command derives a `ptp/<...>` feature branch and launches `ptp-branch-prep` before
  writing any PRD file (it is not branch-exempt, unlike read-only commands such as `/ptp:status`)

#### Scenario: Command emits only a PRD

- **WHEN** `/ptp:prd` completes
- **THEN** the only persistent PRD output it has authored is `openspec/changes/<id>/prd.md` (one
  per targeted epic; no standalone `openspec/prds/` folder is created); the fresh `prd:generate`
  staging file is moved out of `.taskmaster/docs/` (absent after relocation), with at most a renamed
  pre-existing stale backup left behind, plus ordinary branch/directory setup — and it has NOT written
  any `proposal.md`, `design.md`, `tasks.md`, spec delta, or source code, and it recommends `/ptp:plan`
  as the next step

#### Scenario: Selector grammar is unchanged

- **WHEN** `/ptp:prd` resolves `epic:XXXX`, a bare change id, `story:NN`, multiple targets,
  `epic:all`, or an omitted selector
- **THEN** it uses the existing `ptp-change-selector` grammar unchanged and projects the result to a
  set of epics inside `ptp-prd` (the compound `epic:XXXX story:NN` binds as one selector; multiple
  whitespace-separated selectors are each projected to their epic and unioned, order/grouping-
  independently), producing one PRD per epic

#### Scenario: Empty selection — nothing to do

- **WHEN** the selector is omitted (or resolves to all active epics) and no epics are active
- **THEN** the command reports nothing-to-do and exits normally without writing any PRD and without
  erroring

### Requirement: ptp-prd skill

The system SHALL provide a `ptp-prd` skill that owns the PRD-authoring protocol as the single source
of truth the `/ptp:prd` command delegates to. The skill SHALL run the authoring work at `opus.high`
via the `ptp-run-at-model` skill, one foreground subagent per targeted epic in sequence; the wrapped
subagent's own branch guard SHALL be a no-op (it SHALL NOT launch `ptp-branch-prep`). For each epic
the skill SHALL: (1) resolve the prd-taskmaster backend (Phase 0 — atlas-engine MCP if available,
else the `script.py` CLI fallback); (2) pre-load the epic's existing OpenSpec context — aggregated
across every change in the epic in ascending story order (each change's `brainstorm.md` and
`proposal.md` when present, plus the change listing) — as the discovery summary; (3) when the
prd-taskmaster plugin is available, invoke its `prd:generate` skill — and SHALL NOT invoke `prd:go`,
`prd:atlas`, or `prd:discover` (which are interactive) — then, having renamed any pre-existing
`.taskmaster/docs/prd.md` aside beforehand (preservation-safe — never deleted), move (relocate, not
copy) the freshly produced, **non-empty** `.taskmaster/docs/prd.md` to
`openspec/changes/<id>/prd.md` (where `<id>` is the epic's lowest-numbered story); (4) when the
plugin or its backend is absent, its `prd:generate` entry point cannot be resolved (interface drift),
or generation produces no fresh, non-empty `.taskmaster/docs/prd.md`, author a structured PRD inline —
carrying the minimum PRD schema (Problem/Why, Goals, Non-goals, Scope, Users/Stakeholders,
Requirements, Acceptance criteria, Dependencies, Risks, Open questions) — and SHALL say so explicitly
in its report. The PRD output path SHALL be the constant `openspec/changes/<id>/prd.md` under the
resolved change folder (the change folder disambiguates the epic; no slug is encoded in the filename),
and re-running for the same epic SHALL overwrite that epic's PRD deterministically.
The skill SHALL be non-interactive, SHALL produce exactly one PRD per epic (a combined multi-epic PRD
is out of scope for this capability — the non-interactive command exposes no input to request one),
SHALL NOT hard-fail over a missing optional plugin, SHALL NOT emit `proposal.md`, `design.md`,
`tasks.md`, spec deltas, or code, and SHALL NOT create a standalone `openspec/prds/` folder.

#### Scenario: prd-taskmaster present — delegate to prd:generate and relocate output

- **WHEN** the prd-taskmaster plugin is available and the backend resolves
- **THEN** the skill pre-loads the epic context, invokes `prd:generate` (not `prd:go`/`prd:atlas`/
  `prd:discover`), and moves (relocates, not copies) the freshly produced `.taskmaster/docs/prd.md`
  to `openspec/changes/<id>/prd.md`

#### Scenario: prd-taskmaster absent — author inline and say so

- **WHEN** the prd-taskmaster plugin or its backend is not available, its `prd:generate` entry point
  cannot be resolved (interface drift), or `prd:generate` produces no fresh, non-empty `.taskmaster/docs/prd.md`
- **THEN** the skill authors a structured PRD inline (autonomously, with assumptions documented, and
  carrying the minimum PRD schema), writes it to `openspec/changes/<id>/prd.md`, and states
  explicitly in its report that it degraded to the inline path

#### Scenario: Authoring runs at opus.high via ptp-run-at-model

- **WHEN** the skill authors a PRD
- **THEN** it invokes `ptp-run-at-model` at target `opus.high` (one foreground subagent per epic in
  sequence), and the subagent's own branch guard is a no-op that does NOT launch `ptp-branch-prep`

#### Scenario: Non-interactive contract

- **WHEN** the skill runs in its non-interactive subagent
- **THEN** it never calls `AskUserQuestion` and never invokes an interactive prd-taskmaster entry
  point (`prd:go`/`prd:atlas`/`prd:discover`); it uses the pre-loaded epic context as the discovery
  summary instead

#### Scenario: One PRD per epic

- **WHEN** the projected target is multiple epics (e.g. `epic:0019 epic:0020` or `epic:all`)
- **THEN** the skill produces exactly one PRD per epic and never merges epics into a single combined
  PRD (a combined multi-epic PRD is out of scope for this capability)
