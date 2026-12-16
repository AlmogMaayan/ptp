## ADDED Requirements

### Requirement: Codex family entries and the Codex lookup chain

The `ptp-codex-mode` skill SHALL resolve five family entries, `codex.analyze`, `codex.prompt`, `codex.brainstorm`, `codex.plan-review` and `codex.apply-review`, over the layered configuration contract that `ptp-workspace` owns.

A family entry SHALL be valid only when it is a string that passes the `<model>--<effort>` split rule of `skills/ptp-run-at-model/references/codex-model-token.md` step 2, referenced and not restated.

An invalid value SHALL leave the prior layer's value, and the entry SHALL be unset when no layer is valid.  The reader SHALL NOT refuse or STOP.

The skill SHALL define one per-field chain.  The model SHALL be the family entry's model, else `codex.judgment.model`, else `codex.model`, else `gpt-6-astra`.  The effort SHALL be the family entry's effort, else `codex.judgment.reasoningEffort`, else `codex.reasoningEffort`, else `high`.  A call site with no family SHALL start the chain at `codex.judgment.*`.

A read-only call site's family SHALL come from its review kind: `code` is `apply-review`, `artifact` is `plan-review`, `brainstorm` is `brainstorm`, and `prd` has no family.

#### Scenario: Valid family entry wins

- **WHEN** `codex.apply-review` is `gpt-6-codex--medium` and `codex.judgment.model` is `gpt-5.6`
- **THEN** a `code` review resolves model `gpt-6-codex` and effort `medium`

#### Scenario: Invalid family entry falls through without refusing

- **WHEN** `codex.plan-review` is `gpt-6--xhigh` and no other Codex key is set
- **THEN** an `artifact` review resolves `gpt-6-astra` and `high` and the command does not STOP

#### Scenario: Fields fall through independently

- **WHEN** no family entry is set, `codex.judgment.model` is `gpt-5.6`, and no effort key is set
- **THEN** the resolved pair is `gpt-5.6` and `high`

#### Scenario: PRD review skips the family step

- **WHEN** a `prd` review runs and `codex.judgment.reasoningEffort` is `low`
- **THEN** the effort is `low` and no family entry is read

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Canonical Codex invocation flag-append rule

**Reason**: Replaced by *Read-only Codex invocations always name model and effort*.

**Migration**: With no Codex config, runs now send `-m gpt-6-astra -c model_reasoning_effort=high`.
