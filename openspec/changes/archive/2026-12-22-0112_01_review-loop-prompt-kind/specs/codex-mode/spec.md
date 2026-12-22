## MODIFIED Requirements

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
