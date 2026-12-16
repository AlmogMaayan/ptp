# codex-mode — spec delta for `0004_01_orchestrators-honor-codex-mode`

## ADDED Requirements

### Requirement: codex.mode resolution from layered config

The system SHALL provide a single canonical contract (the `ptp-codex-mode` skill) for resolving
`codex.mode`. Resolution SHALL read the global config (`~/.claude/ptp/config.json`) and then the
project config (`<repo>/.claude/ptp/config.json`), with the project value overriding the global
value key-by-key. The resolved value SHALL be one of `auto`, `required`, or `off`. A missing file,
missing key, unparseable JSON, or an out-of-enum value SHALL resolve to the default `auto` —
resolution SHALL NOT fail or stop the command over a configuration typo.

#### Scenario: Project value overrides global

- **WHEN** the global config sets `codex.mode` to `off` and the project config sets it to `required`
- **THEN** the resolved mode is `required`

#### Scenario: Missing or malformed config defaults to auto

- **WHEN** neither config file exists, or the file exists but the key is absent, the JSON is
  unparseable, or the value is not one of `auto`/`required`/`off`
- **THEN** the resolved mode is `auto` and the command proceeds without stopping

### Requirement: Dual-reviewer Codex-phase decision honors codex.mode

The dual-reviewer orchestrators SHALL decide whether to run their Codex phase based on the resolved `codex.mode`. This applies to `/ptp:review-full`, `/ptp:review-plan-full`, `/ptp:full`, and
`/ptp:full-run`.
In `required` mode the Codex phase MUST run, and if `codex --version` fails the command SHALL STOP
with an install-or-change-mode message. In `auto` mode the Codex phase SHALL run when `codex` is on
PATH and SHALL otherwise be skipped in favor of a Superpowers-only run. In `off` mode the Codex
phase SHALL be skipped without probing PATH. The Superpowers (non-Codex) review phase SHALL always
run regardless of mode.

#### Scenario: auto with Codex available runs the Codex phase

- **WHEN** the resolved mode is `auto` and `codex` is on PATH
- **THEN** the orchestrator runs both the Superpowers phase and the Codex phase, exactly as before
  this change

#### Scenario: auto with Codex missing degrades to Superpowers-only

- **WHEN** the resolved mode is `auto` and `codex` is not on PATH
- **THEN** the orchestrator runs the Superpowers phase only, does not stop, and the run is treated
  as a successful single-reviewer run

#### Scenario: off skips the Codex phase without probing PATH

- **WHEN** the resolved mode is `off`
- **THEN** the orchestrator runs the Superpowers phase only and does not invoke or probe for `codex`

#### Scenario: required with Codex missing stops the command

- **WHEN** the resolved mode is `required` and `codex` is not on PATH
- **THEN** the orchestrator STOPs with a message to install Codex or change the mode, and performs
  no review work that depends on the mode decision being relaxed

### Requirement: A skipped Codex phase is never silent

A dual-reviewer orchestrator SHALL report any Codex-phase skip in its end-of-run summary. When the Codex phase is skipped due to mode resolution (either `off`, or
`auto` with `codex` absent), the summary SHALL use the form
`Codex phase skipped (mode=…)`, and for the `auto`-with-missing-codex case SHALL additionally
indicate that `codex` was not found.

#### Scenario: Skip is reported in the summary

- **WHEN** the Codex phase is skipped because the mode is `off`, or because the mode is `auto` and
  `codex` is absent
- **THEN** the orchestrator's end-of-run summary contains a line stating the Codex phase was skipped
  and the resolved mode, so a single-reviewer run is always visible

### Requirement: Convergence gates accept a mode-skipped Codex phase as success

`/ptp:review-full` and `/ptp:review-plan-full` SHALL expose, in their human-facing summary, a
terminal label representing "Superpowers phase converged; Codex phase skipped by mode" that is
distinct from the both-phases label. `/ptp:full`'s plan-convergence gate and `ptp-full-run`'s
review-convergence gate SHALL treat a review whose Codex phase was skipped by mode as success —
equivalent to both phases converging — and SHALL NOT treat a legitimately mode-skipped Codex phase
as a non-convergence halt. How the gate-success outcome is represented to the `ptp-full-run`
workflow (e.g. the `ptp-review` agent returning `BOTH_PHASES_DONE`, or widening the accepted set) is
an implementation choice; the required observable behavior is that a mode-skip never halts the run.

#### Scenario: full-run does not halt on a mode-skipped review

- **WHEN** a story's `review-full` converges on the Superpowers phase and skips the Codex phase
  because `codex.mode` resolved to `off` (or `auto` with `codex` absent)
- **THEN** `ptp-full-run` treats that story's review as converged and continues to the next story
  rather than setting `halted`

#### Scenario: full's plan-convergence gate accepts a mode-skipped plan review

- **WHEN** a slice's `review-plan-full` converges on the Superpowers phase and skips the Codex phase
  by mode
- **THEN** `/ptp:full` treats the slice as plan-converged and proceeds, rather than stopping before
  the run phase

### Requirement: Explicit Codex commands bypass the mode gate

The explicit `/ptp:codex-*` commands SHALL always attempt Codex regardless of the resolved `codex.mode`, because invoking them is itself an explicit request for the Codex reviewer. This covers `/ptp:codex-review`, `/ptp:codex-review-loop`,
`/ptp:codex-review-plan`, `/ptp:codex-review-plan-loop`, and `/ptp:codex-review-uncommitted`.
They SHALL still require `codex` on PATH and STOP if it
is genuinely missing. The mode gate SHALL NOT cause these commands to skip Codex.

#### Scenario: codex-review runs even when mode is off

- **WHEN** `codex.mode` resolves to `off` and the user runs `/ptp:codex-review`
- **THEN** the command still attempts the Codex review (and only stops if `codex` is not on PATH),
  because the explicit command overrides the mode
