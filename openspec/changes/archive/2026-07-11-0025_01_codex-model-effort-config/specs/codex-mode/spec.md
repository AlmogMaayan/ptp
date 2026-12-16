# codex-mode Specification (delta for 0025_01_codex-model-effort-config)

## ADDED Requirements

### Requirement: codex.model and codex.reasoningEffort resolution from layered config

The system SHALL resolve two optional Codex-invocation overrides, `codex.model` and
`codex.reasoningEffort`, through the same canonical contract (the `ptp-codex-mode` skill) and the same
layered files as `codex.mode`. Resolution SHALL read the global config
(`~/.claude/ptp/config.json`) and then the project config (`<repo>/.claude/ptp/config.json`), with the
project value overriding the global value key-by-key. `codex.model` SHALL be a non-empty string; a
missing/empty/non-string value SHALL resolve to **unset**. `codex.reasoningEffort` SHALL be one of
`minimal`, `low`, `medium`, or `high`; any other value SHALL resolve to **unset**. The two keys SHALL
resolve **independently** — one MAY be set while the other is unset. A missing file, missing key,
unparseable JSON, wrong-type value, or out-of-set value SHALL resolve to unset — resolution SHALL NOT
fail or stop the command over a configuration typo. When a key is unset, no corresponding flag SHALL be
appended to the Codex invocation.

#### Scenario: Project value overrides global for each key

- **WHEN** the global config sets `codex.model` to `gpt-5.5` and the project config sets it to
  `gpt-5.6`
- **THEN** the resolved model is `gpt-5.6`

#### Scenario: Each key resolves independently

- **WHEN** `codex.model` is set to `gpt-5.6` and `codex.reasoningEffort` is not set in any layer
- **THEN** the resolved model is `gpt-5.6` and the resolved reasoning effort is unset

#### Scenario: Missing or malformed values resolve to unset

- **WHEN** a config file is missing, the key is absent, the JSON is unparseable, `codex.model` is an
  empty string, or `codex.reasoningEffort` is not one of `minimal`/`low`/`medium`/`high`
- **THEN** the affected key resolves to unset, no corresponding flag is appended, and the command
  proceeds without stopping

### Requirement: Canonical Codex invocation flag-append rule

The `ptp-codex-mode` skill SHALL define, in exactly one place, the canonical rule for assembling a
Codex invocation from the resolved `codex.model` and `codex.reasoningEffort` values, and every ptp
call site that runs `codex exec` SHALL reference that rule rather than restating it. The rule SHALL
assemble the invocation as `codex exec -s read-only [ -m <model> ] [ -c model_reasoning_effort=<effort> ] -`:
the `-m <model>` flag SHALL be appended if and only if `codex.model` is set; the
`-c model_reasoning_effort=<effort>` flag SHALL be appended if and only if `codex.reasoningEffort` is
set; both flags SHALL be placed before the trailing stdin marker `-`; the `-s read-only` sandbox flag
SHALL always be retained; and the invocation SHALL NOT include `--full-auto`,
`--sandbox workspace-write`, or `--dangerously-bypass-approvals-and-sandbox`. When both keys are unset,
the assembled invocation SHALL be exactly `codex exec -s read-only -` — byte-identical to the behavior
before this change. The rule SHALL apply to every `codex exec` invocation regardless of how the Codex
phase was entered — both the mode-gated dual-reviewer commands and the always-Codex `/ptp:codex-*`
explicit-override commands — because model/effort configure how Codex runs once invoked and are
orthogonal to the `codex.mode` gate that decides whether it runs.

#### Scenario: Both keys set appends both flags before the stdin marker

- **WHEN** `codex.model` resolves to `gpt-5.6` and `codex.reasoningEffort` resolves to `high`
- **THEN** the assembled invocation is
  `codex exec -s read-only -m gpt-5.6 -c model_reasoning_effort=high -`

#### Scenario: Only one key set appends only that flag

- **WHEN** `codex.reasoningEffort` resolves to `high` and `codex.model` is unset
- **THEN** the assembled invocation is `codex exec -s read-only -c model_reasoning_effort=high -`

#### Scenario: Both keys unset preserves today's invocation

- **WHEN** neither `codex.model` nor `codex.reasoningEffort` is set
- **THEN** the assembled invocation is exactly `codex exec -s read-only -`, with no `-m` or `-c` flag
  appended

#### Scenario: Explicit Codex command still applies the flags

- **WHEN** the user runs an explicit `/ptp:codex-*` command (which bypasses the `codex.mode` gate) and
  `codex.model` and/or `codex.reasoningEffort` are set
- **THEN** the command assembles its `codex exec` invocation via the flag-append rule, appending the
  resolved flags, while keeping `-s read-only` and the stdin marker
