# codex-mode — spec delta (0027_02)

## ADDED Requirements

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
and the `codex exec -s read-only [-m <model>] [-c model_reasoning_effort=<effort>] -` flag-append
rule SHALL all apply unchanged. All Codex-invocation mechanics SHALL remain owned by
`ptp-codex-mode`.

#### Scenario: Codex reviewer path is byte-identical to today

- **WHEN** the resolved reviewer is Codex and `codex.mode` is `auto` with `codex` on PATH
- **THEN** the Codex reviewer phase runs via the unchanged `codex exec` flag-append rule, and the
  skip line, terminal state, and required/auto/off decisions behave exactly as before this change
