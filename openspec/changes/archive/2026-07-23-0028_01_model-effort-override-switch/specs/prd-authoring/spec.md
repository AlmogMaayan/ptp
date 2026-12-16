# prd-authoring — spec delta (0028_01)

## MODIFIED Requirements

### Requirement: ptp-prd skill

The system SHALL provide a `ptp-prd` skill that owns the PRD-authoring protocol as the single source
of truth the `/ptp:prd` command delegates to. The skill SHALL run the authoring work via the
`ptp-run-at-model` skill at `opus.high` **by default** (when no valid `model:` override is supplied —
see the override paragraph below; a valid override replaces `opus.high` as the target), one foreground
subagent per targeted epic in sequence; the wrapped subagent's own branch guard SHALL be a no-op (it
SHALL NOT launch `ptp-branch-prep`). For each epic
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

**The `/ptp:prd` command SHALL additionally accept an optional `model:<model>.<effort>` override
token**, recognized anywhere in the raw `$ARGUMENTS` text, per the "ptp-run-at-model accepts an
optional caller-side `model:` override token" requirement of the `run-at-model` capability. Because
`commands/prd.md` performs outer-session work on raw `$ARGUMENTS` — free-text-vs-selector
classification and free-text branch-name derivation — and cuts the branch **before** it invokes the
`ptp-prd` skill, the token SHALL be parsed, validated, and stripped **in `commands/prd.md`'s outer
session before that classification and branch-name derivation, and before the branch guard cuts a
branch** (not delegated to `ptp-prd`, which runs only after the branch is already cut). `commands/prd.md`
SHALL then pass the token-free `$ARGUMENTS` and the single resolved target into the `ptp-prd` skill,
which applies its existing selector-to-epic projection and free-text `<desc>` derivation to that
already-token-free text (so the token never contaminates either path or a derived branch name) and
SHALL NOT re-parse a `model:` token. When present and valid, the resolved target SHALL replace
`opus.high` for **every** per-epic `ptp-run-at-model` invocation in that command's run (the same
override applies uniformly across all targeted epics); when absent, every per-epic invocation SHALL
target `opus.high` exactly as before this requirement's addition. When the token is present but invalid,
the command SHALL refuse and stop in the outer session before any epic projection, branch-name
derivation, branch-guard evaluation, or subagent spawn, reporting the offending token(s) and the valid
model/effort enums.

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

- **WHEN** the skill authors a PRD and no `model:` override token was supplied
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

#### Scenario: prd honors a valid model: override across every targeted epic

- **WHEN** the user runs `/ptp:prd epic:all model:sonnet.low`
- **THEN** `commands/prd.md`'s outer session parses and strips the `model:sonnet.low` token before its
  own free-text classification, branch-name derivation, branch guard, and the downstream epic
  projection, and every per-epic `ptp-run-at-model` invocation in the resulting sequence targets
  `sonnet.low` instead of `opus.high`

#### Scenario: prd refuses an invalid model: token before any epic work

- **WHEN** the user runs `/ptp:prd model:opus.turbo` (an unrecognized effort name)
- **THEN** the command STOPs in the outer session reporting the offending token and the valid model/
  effort enums, without projecting any epic, cutting a branch, or spawning a subagent
