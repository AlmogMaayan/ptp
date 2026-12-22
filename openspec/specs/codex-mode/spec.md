# codex-mode Specification

## Purpose
TBD - created by archiving change 0004_01_orchestrators-honor-codex-mode. Update Purpose after archive.

## Requirements

### Requirement: Every Codex review round runs synchronously

Each `codex exec` review round SHALL be run as **one blocking call**: the prompt piped, the process
waited on, its output read. The call SHALL NOT be backgrounded, SHALL NOT be launched and polled, and
SHALL be given a generous timeout, a closed-book review of a bounded artifact set taking minutes.

A caller SHALL NOT return an in-progress note in place of a terminal state. Where room runs out it
SHALL return the terminal state actually reached, with an honest tally of the rounds that did run.

Where an "unsupported model"
error appears, it SHALL be verified with a one-line smoke test using the same assembled invocation before Codex is concluded unavailable,
because under `codex.mode = required` the reviewer is mandatory and abandoning the phase on an
unverified error silently drops a required review.

#### Scenario: A backgrounded round is not a terminal state

- **WHEN** a reviewer launches `codex exec` in the background and reports that the review is in
  progress
- **THEN** that violates this requirement; the round is run as one blocking call and a terminal state
  is returned

#### Scenario: An unsupported-model error is verified before abandoning

- **WHEN** a `codex exec` invocation reports an unsupported model
- **THEN** a one-line smoke test is run before concluding Codex is unavailable, rather than skipping
  the Codex phase

### Requirement: codex.mode resolution from layered config

The system SHALL provide a single canonical contract (the `ptp-codex-mode` skill) for resolving
`codex.mode`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`,
restating neither its layer list nor its precedence. The resolved value SHALL be one of `auto`, `required`, or `off`. A layer whose file is missing,
whose key is absent, whose JSON is unparseable, or whose value is out of enum SHALL leave the
previously resolved value unchanged, the default `auto` applying only when no layer supplies a valid
value — resolution SHALL NOT fail or stop the command over a configuration typo.

#### Scenario: Project value overrides global

- **WHEN** the global config sets `codex.mode` to `off` and the project config sets it to `required`
- **THEN** the resolved mode is `required`

#### Scenario: Missing or malformed config defaults to auto

- **WHEN** no configuration layer supplies a valid `codex.mode` — every layer is missing, has the
  key absent, has unparseable JSON, or has a value that is not one of `auto`/`required`/`off`
- **THEN** the resolved mode is `auto` and the command proceeds without stopping

### Requirement: Dual-reviewer Codex-phase decision honors codex.mode

The dual-reviewer orchestrators SHALL decide whether to run their Codex phase based on the resolved `codex.mode`. This applies to `/ptp:review-full`, `/ptp:review-plan-full`, `/ptp:full`, and
`/ptp:full-apply`.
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
distinct from the both-phases label. `/ptp:full`'s plan-convergence gate and `ptp-full-apply`'s
review-convergence gate SHALL treat a review whose Codex phase was skipped by mode as success —
equivalent to both phases converging — and SHALL NOT treat a legitimately mode-skipped Codex phase
as a non-convergence halt. How the gate-success outcome is represented to the `ptp-full-apply`
workflow (e.g. the `ptp-review` agent returning `BOTH_PHASES_DONE`, or widening the accepted set) is
an implementation choice; the required observable behavior is that a mode-skip never halts the run.

#### Scenario: full-apply does not halt on a mode-skipped review

- **WHEN** a story's `review-full` converges on the Superpowers phase and skips the Codex phase
  because `codex.mode` resolved to `off` (or `auto` with `codex` absent)
- **THEN** `ptp-full-apply` treats that story's review as converged and continues to the next story
  rather than setting `halted`

#### Scenario: full's plan-convergence gate accepts a mode-skipped plan review

- **WHEN** a slice's `review-plan-full` converges on the Superpowers phase and skips the Codex phase
  by mode
- **THEN** `/ptp:full` treats the slice as plan-converged and proceeds, rather than stopping before
  the apply phase

### Requirement: Explicit Codex commands bypass the mode gate

The explicit `/ptp:codex-*` commands SHALL always attempt Codex regardless of the resolved `codex.mode`, because invoking them is itself an explicit request for the Codex reviewer. This covers `/ptp:codex-review`, `/ptp:codex-review-loop`,
`/ptp:codex-review-plan`, `/ptp:codex-review-plan-loop`, and `/ptp:codex-review-uncommitted`.
They SHALL still require `codex` on PATH and STOP if it
is genuinely missing. The mode gate SHALL NOT cause these commands to skip Codex.

#### Scenario: codex-review runs even when mode is off

- **WHEN** `codex.mode` resolves to `off` and the user runs `/ptp:codex-review`
- **THEN** the command still attempts the Codex review (and only stops if `codex` is not on PATH),
  because the explicit command overrides the mode

### Requirement: codex.model and codex.reasoningEffort resolution from layered config

The system SHALL resolve two optional Codex-invocation overrides, `codex.model` and
`codex.reasoningEffort`, through the same canonical contract (the `ptp-codex-mode` skill) and the same
layered contract as `codex.mode`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`,
restating neither its layer list nor its precedence. `codex.model` SHALL be a non-empty string; a
missing/empty/non-string value SHALL resolve to **unset**. `codex.reasoningEffort` SHALL be one of
`minimal`, `low`, `medium`, or `high`; any other value SHALL resolve to **unset**. The two keys SHALL
resolve **independently** — one MAY be set while the other is unset. A layer whose file is missing,
whose key is absent, whose JSON is unparseable, or whose value is of the wrong type or out of set
SHALL leave the previously resolved value for that key unchanged, unset applying only when no layer
supplies a valid value — resolution SHALL NOT fail or stop the command over a configuration typo. An unset key SHALL supply no value;
which flags an invocation carries SHALL be decided by the Codex lookup chain or the Codex main invocation rule.

#### Scenario: Project value overrides global for each key

- **WHEN** the global config sets `codex.model` to `gpt-5.5` and the project config sets it to
  `gpt-5.6`
- **THEN** the resolved model is `gpt-5.6`

#### Scenario: Each key resolves independently

- **WHEN** `codex.model` is set to `gpt-5.6` and `codex.reasoningEffort` is not set in any layer
- **THEN** the resolved model is `gpt-5.6` and the resolved reasoning effort is unset

#### Scenario: Missing or malformed values resolve to unset

- **WHEN** no configuration layer supplies a valid value for a key — every layer is missing, has the
  key absent, has unparseable JSON, sets `codex.model` to an empty string, or sets
  `codex.reasoningEffort` to a value that is not one of `minimal`/`low`/`medium`/`high`
- **THEN** the affected key resolves to unset and the command
  proceeds without stopping

### Requirement: Symmetric reviewer-gate invariant

The `ptp-codex-mode` skill SHALL express the reviewer gate around the symmetric invariant: the
**main agent's** phase always runs, and only the **reviewer agent's** phase is gated. The main
and reviewer agents SHALL be those resolved by the `ptp-agent-roles` skill from `roles.main`.
Today's rule ("the Superpowers phase always runs; only the Codex phase is gated") SHALL be
expressed as the special case where the reviewer is Codex (i.e. `roles.main = claude`).

#### Scenario: Default roles reproduce the Superpowers-always-runs rule

- **WHEN** `roles.main` resolves to `claude`, so the main agent is Claude and the reviewer is
  Codex
- **THEN** the Claude (Superpowers) phase always runs and only the Codex reviewer phase is gated,
  exactly as before this change

#### Scenario: Reversed roles gate the reviewer, not the main

- **WHEN** `roles.main` resolves to `codex`, so the main agent is Codex and the reviewer is Claude
- **THEN** the Codex main phase always runs and the Claude reviewer is the phase the reviewer
  gate applies to — how that gate resolves for a Claude reviewer is specified by the next
  requirement (a Claude reviewer always runs)

### Requirement: Claude reviewer always runs and ignores codex.mode

When the resolved reviewer is Claude (`roles.main = codex`), the reviewer phase SHALL be the
Superpowers review loop and SHALL always run — it SHALL NOT be gated by `codex.mode`, SHALL NOT
probe PATH with `codex --version`, and SHALL NOT invoke `codex exec`. `codex.mode`, `codex.model`,
and `codex.reasoningEffort` SHALL NOT be consulted for a Claude reviewer's gate. (When
`roles.main = codex`, those keys instead govern the main Codex invocation, which is specified by a
separate change and is out of scope for the reviewer gate.)

#### Scenario: codex.mode=off does not suppress a Claude reviewer

- **WHEN** the resolved reviewer is Claude and `codex.mode` is `off`
- **THEN** the Claude reviewer phase still runs, because `codex.mode` concerns the Codex CLI and
  does not gate a Claude phase

#### Scenario: A Claude reviewer performs no Codex probing or invocation

- **WHEN** the resolved reviewer is Claude
- **THEN** the reviewer gate does not run `codex --version` and does not build or run any
  `codex exec` command

### Requirement: codex.mode composes with the reviewer identity

The `ptp-codex-mode` skill SHALL state that `codex.mode` gates the reviewer phase **only when the
reviewer is Codex**. When the reviewer is Codex, the existing `codex.mode` decision table
(`required` → run or STOP if `codex` absent; `auto` → run if `codex` on PATH else skip and
report; `off` → skip without probing), the non-silent-skip line, the mode-skip terminal state,
and the `codex exec -s read-only -m <model> -c model_reasoning_effort=<effort> -` invocation
rule SHALL all apply unchanged. All Codex-invocation mechanics SHALL remain owned by
`ptp-codex-mode`.

#### Scenario: Codex reviewer path is byte-identical to today

- **WHEN** the resolved reviewer is Codex and `codex.mode` is `auto` with `codex` on PATH
- **THEN** the Codex reviewer phase runs via the invocation rule above, and the
  skip line, terminal state, and required/auto/off decisions behave exactly as before this change

### Requirement: codex.mechanical.* and codex.judgment.* resolution from layered config

The system SHALL resolve two per-command-tier Codex-invocation override groups through the same
canonical contract (the `ptp-codex-mode` skill) and the same layered configuration contract as
`codex.model` and `codex.reasoningEffort`. The **mechanical** tier serves the command family that
resolves `sonnet.medium` under `roles.main=claude`, and the **judgment** tier serves the family that
resolves `opus.high`; the mechanical-vs-judgment classification is the one `ptp-run-at-model`'s Claude
table already carries. Each tier SHALL carry two keys under the existing `codex` parent:

- `codex.mechanical.model` and `codex.judgment.model` SHALL each be a non-empty string; a
  missing/empty/non-string value SHALL resolve to **unset**.
- `codex.mechanical.reasoningEffort` and `codex.judgment.reasoningEffort` SHALL each be one of
  `minimal`, `low`, `medium`, or `high`; any other value SHALL resolve to **unset**.

Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither
its layer list nor its precedence. The four keys SHALL resolve **independently** — any one MAY be set
while the others are unset, and setting one SHALL never imply another. A layer whose file is missing,
whose key is absent, whose JSON is unparseable, or whose value is of the wrong type or out of set SHALL
leave the previously resolved value for that key unchanged, unset applying only when no layer supplies a
valid value — resolution SHALL NOT fail or stop the command over a configuration typo.

These four keys SHALL be **resolve-only in this change**: no ptp command, skill, workflow, or dispatch
SHALL consume or act on the resolved values, and the flat `codex.model` / `codex.reasoningEffort` pair
and every `codex exec` invocation SHALL behave identically to their behavior before this change. The
first consumer SHALL be `0076_02_run-at-model-codex-tier-consume`, and the resolution block SHALL name
it so no reader concludes that setting a tier key changes dispatch today.

#### Scenario: Each tier key resolves independently

- **WHEN** `codex.judgment.model` is set to `gpt-5.6-codex` and no layer sets any other tier key
- **THEN** the resolved `codex.judgment.model` is `gpt-5.6-codex` and
  `codex.judgment.reasoningEffort`, `codex.mechanical.model`, and `codex.mechanical.reasoningEffort`
  are each unset

#### Scenario: Project value overrides global for a tier key

- **WHEN** the global config sets `codex.mechanical.reasoningEffort` to `low` and the project config
  sets it to `medium`
- **THEN** the resolved `codex.mechanical.reasoningEffort` is `medium`

#### Scenario: Missing or malformed tier values resolve to unset

- **WHEN** no configuration layer supplies a valid value for a tier key — every layer is missing, has
  the key absent, has unparseable JSON, sets a tier `model` to an empty string, or sets a tier
  `reasoningEffort` to a value that is not one of `minimal`/`low`/`medium`/`high`
- **THEN** the affected key resolves to unset and the command proceeds without stopping

#### Scenario: An invalid layer does not clear an earlier valid tier value

- **WHEN** the global config validly sets `codex.judgment.reasoningEffort` to `high` and the project
  config sets it to an out-of-set value such as `xhigh`
- **THEN** the invalid project layer is ignored, the resolved value stays `high`, and nothing throws
  or STOPs

#### Scenario: Tier keys are resolved but consumed by nothing in this change

- **WHEN** any of the four tier keys is set to a valid value and any ptp command runs
- **THEN** every `codex exec` invocation, the flat `codex.model`/`codex.reasoningEffort` resolution,
  and every dispatch target are identical to their behavior before this change, because no consumer
  reads a tier key in this change

### Requirement: Codex family entries and the Codex lookup chain

The `ptp-codex-mode` skill SHALL resolve five family entries, `codex.analyze`, `codex.prompt`, `codex.brainstorm`, `codex.plan-review` and `codex.apply-review`, over the layered configuration contract that `ptp-workspace` owns.

A family entry SHALL be valid only when it is a string that passes the `<model>--<effort>` split rule of `skills/ptp-run-at-model/references/codex-model-token.md` step 2, referenced and not restated.

An invalid value SHALL leave the prior layer's value, and the entry SHALL be unset when no layer is valid.  The reader SHALL NOT refuse or STOP.

The skill SHALL define one per-field chain.  The model SHALL be the family entry's model, else `codex.judgment.model`, else `codex.model`, else `gpt-6-astra`.  The effort SHALL be the family entry's effort, else `codex.judgment.reasoningEffort`, else `codex.reasoningEffort`, else `high`.  A call site with no family SHALL start the chain at `codex.judgment.*`.

A read-only call's family SHALL follow its kind: `code` is `apply-review`, `artifact` is `plan-review`, and `brainstorm` and `prompt` are their own.

#### Scenario: Valid family entry wins

- **WHEN** `codex.apply-review` is `gpt-6-codex--medium` and `codex.judgment.model` is `gpt-5.6`
- **THEN** a `code` review resolves model `gpt-6-codex` and effort `medium`

#### Scenario: Invalid family entry falls through without refusing

- **WHEN** `codex.plan-review` is `gpt-6--xhigh` and no other Codex key is set
- **THEN** an `artifact` review resolves `gpt-6-astra` and `high` and the command does not STOP

#### Scenario: Fields fall through independently

- **WHEN** no family entry is set, `codex.judgment.model` is `gpt-5.6`, and no effort key is set
- **THEN** the resolved pair is `gpt-5.6` and `high`

#### Scenario: A prompt call uses the prompt family

- **WHEN** `codex.prompt` is `gpt-6--low` and the loop makes a Codex `prompt` review or fix call
- **THEN** the call resolves model `gpt-6` and effort `low`

### Requirement: Read-only Codex invocations always name model and effort

The `ptp-codex-mode` skill SHALL define, in exactly one place, the rule for assembling every read-only `codex exec` invocation, and every such call site SHALL reference it rather than restate it.

The rule SHALL assemble `codex exec -s read-only -m <model> -c model_reasoning_effort=<effort> -`, taking `<model>` and `<effort>` from the Codex lookup chain for the call site's family.  Both flags SHALL always be present, before the trailing stdin marker `-`.

The `-s read-only` flag SHALL always be kept.  The invocation SHALL NOT include `--full-auto`, `--sandbox workspace-write`, or `--dangerously-bypass-approvals-and-sandbox`.

The rule SHALL apply to the mode-gated reviewer phases, the `main=codex` single-pass reviewers, and the `/ptp:codex-*` overrides.  No call site SHALL emit a bare `codex exec -s read-only -` or drop `-m` to retry after a model error.

#### Scenario: Nothing configured names the built-in default

- **WHEN** no Codex model or effort key is set at any layer
- **THEN** the invocation is exactly `codex exec -s read-only -m gpt-6-astra -c model_reasoning_effort=high -`

#### Scenario: Explicit Codex command uses its kind's family

- **WHEN** the user runs `/ptp:codex-review-plan` and `codex.plan-review` is `gpt-6--low`
- **THEN** the invocation carries `-m gpt-6 -c model_reasoning_effort=low` and keeps `-s read-only`
