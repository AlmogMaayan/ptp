## ADDED Requirements

### Requirement: Codex main invocation sources model and effort by family, then tier

The Codex main invocation SHALL resolve its model and reasoning effort in this order of cases.

**Family commands.**  When the running command belongs to one of the five families (analyze, prompt, brainstorm, plan-review, apply-review) per the family membership that `ptp-config` owns, the invocation SHALL take its model and effort from the Codex lookup chain that `ptp-codex-mode` owns, for that family.  Family membership SHALL win over the caller target literal.  Both `-m <model>` and `-c model_reasoning_effort=<effort>` SHALL always be sent, ending at `gpt-6-astra` / `high` when nothing is configured.

**Other tier commands.**  Any other command with a fixed caller target literal SHALL keep tier sourcing: `sonnet.medium` selects the mechanical tier keys and `opus.high` the judgment tier keys, both resolved by `ptp-codex-mode`.  Each field SHALL fall back on its own to flat `codex.model` / `codex.reasoningEffort`, and any other literal SHALL take the flat fallback.  A flag SHALL be sent only for a set field, and a config typo SHALL NOT STOP the run.

The `effort.md`-driven arm used by `/ptp:apply` SHALL be out of scope for this requirement and unchanged.

The write-capable main invocation SHALL remain a distinct call site owned by `ptp-run-at-model`.  It SHALL NOT relax the read-only sandbox rule that `ptp-codex-mode` owns, and SHALL NOT use `--dangerously-bypass-approvals-and-sandbox`.

#### Scenario: Family command with nothing configured names gpt-6-astra

- **WHEN** the main agent is `codex`, `/ptp:analyze` runs, and no Codex model or effort key is set
- **THEN** the invocation carries `-m gpt-6-astra -c model_reasoning_effort=high`

#### Scenario: Family entry wins over a non-tier target literal

- **WHEN** the main agent is `codex`, `/ptp:review` runs with caller target `sonnet.high`, and `codex.apply-review` is `gpt-6--medium`
- **THEN** the invocation uses model `gpt-6` and effort `medium`

#### Scenario: Mechanical-tier command keeps tier sourcing and no default

- **WHEN** the main agent is `codex`, the caller target is `sonnet.medium`, the command is in no family, and no Codex key is set
- **THEN** the invocation sends neither `-m` nor `-c model_reasoning_effort`

#### Scenario: Judgment-tier non-family command uses the judgment tier

- **WHEN** the main agent is `codex`, `/ptp:plan` runs at `opus.high`, and `codex.judgment.model` is set
- **THEN** the invocation uses the judgment tier's model, falling back to flat `codex.*` per field

## REMOVED Requirements

### Requirement: Codex main invocation reuses codex.model and codex.reasoningEffort

**Reason**: Replaced by *Codex main invocation sources model and effort by family, then tier*.

**Migration**: None for non-family commands.
