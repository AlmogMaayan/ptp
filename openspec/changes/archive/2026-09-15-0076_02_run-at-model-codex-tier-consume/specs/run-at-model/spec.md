# run-at-model — spec delta for `0076_02_run-at-model-codex-tier-consume`

## MODIFIED Requirements

### Requirement: Codex main invocation reuses codex.model and codex.reasoningEffort

The Codex main invocation SHALL resolve its model and reasoning effort **by command tier** for a tier
command — a command whose caller supplies a fixed Claude target literal. It SHALL classify the running
command into the same mechanical and judgment tiers the Claude target table uses, unchanged: a caller
target of `sonnet.medium` (the mechanical family) SHALL select the mechanical Codex tier, and a caller
target of `opus.high` (the judgment family) SHALL select the judgment Codex tier. It SHALL take the
Codex model string and reasoning effort for the selected tier from the per-tier Codex config keys owned
and resolved by `ptp-codex-mode` (defined by `0076_01_codex-command-tier-config`). This replaces the
previous flat sourcing, in which every Codex main run took its model from `codex.model` and its effort
from `codex.reasoningEffort` regardless of the command. The previous prohibition on new config keys is
**overturned**: the per-tier keys are sanctioned as the primary source for tier commands.

The invocation SHALL be forgiving. When the selected tier key is missing, malformed, or otherwise
unresolved, and when the caller target is neither the mechanical nor the judgment literal, the
invocation SHALL fall back to the flat `codex.model` / `codex.reasoningEffort` values (resolved by
`ptp-codex-mode`) and SHALL NOT STOP over a tier-config typo. The per-tier keys' own layered forgiving
resolution SHALL be owned by `ptp-codex-mode`; this invocation SHALL only select the tier and apply the
flat fallback.

The write-capable main invocation SHALL remain a distinct call site owned by `ptp-run-at-model` and
SHALL NOT relax the read-only sandbox rule that `ptp-codex-mode` owns for the Codex reviewer; it SHALL
NOT use `--dangerously-bypass-approvals-and-sandbox`. The `effort.md`-driven target arm used by
`/ptp:apply` ("read line 1 of `effort.md`") SHALL be out of scope for this requirement and unchanged.

#### Scenario: Mechanical-tier command uses the mechanical Codex tier

- **WHEN** the main agent is `codex`, the caller target is `sonnet.medium`, and the mechanical Codex
  tier key is set
- **THEN** the write-capable `codex exec` invocation uses the mechanical tier's Codex model and
  reasoning effort

#### Scenario: Judgment-tier command uses the judgment Codex tier

- **WHEN** the main agent is `codex`, the caller target is `opus.high`, and the judgment Codex tier key
  is set
- **THEN** the write-capable `codex exec` invocation uses the judgment tier's Codex model and reasoning
  effort

#### Scenario: Codex main model and effort come from existing config

- **WHEN** the main agent is `codex`, the selected tier key is unresolved (missing or malformed) or the
  caller target is neither literal, and `codex.model` / `codex.reasoningEffort` are set
- **THEN** the invocation falls back to the flat `codex.model` / `codex.reasoningEffort` values and does
  not STOP over a tier-config typo

#### Scenario: Reviewer read-only rule is untouched

- **WHEN** this change adds the tier-based main invocation
- **THEN** the Codex reviewer invocation owned by `ptp-codex-mode` remains `-s read-only` and is not
  loosened

### Requirement: The main-agent path documents its harness, sandbox, nesting, and effort constraints

The `ptp-run-at-model` skill SHALL document four constraints for the Codex main direction: the
Claude Code session remains the outer harness (a `codex` main run is a shell-out that returns
control to the session, not a Codex-launched session); the main implementer uses a write-capable
sandbox whose safety implications differ from the read-only reviewer; a `codex exec` main run is a
shell-out and not a Claude Agent-tool nesting level; and effort is a soft hint in both directions in
the sense that it never hard-guarantees the model's deliberation — for `claude` it is the prompt
directive, and for `codex` it is the resolved reasoning effort applied as an explicit Codex runtime
setting (`-c model_reasoning_effort=<effort>`) plus an optional soft prompt hint. (The requirement that
the branch guard and abort-preconditions run in the outer session before any main work in both
directions is owned by the "Outer session runs preconditions and the branch guard before spawning"
requirement above.)

#### Scenario: The four constraints are documented for the Codex main direction

- **WHEN** `ptp-run-at-model` documents the `main=codex` direction
- **THEN** it states all four constraints: the Claude Code session stays the outer harness; the main
  implementer's write-capable sandbox and its safety implications; the `codex exec` run is a
  shell-out and not a Claude Agent-tool nesting level; and effort is a soft hint (a prompt directive
  for `claude`; the resolved reasoning effort as an explicit runtime setting plus an optional soft
  prompt hint for `codex`)
