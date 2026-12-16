# run-at-model Specification (delta)

## MODIFIED Requirements

### Requirement: apply and effort acknowledge the main agent may be Codex

The `/ptp:apply` step SHALL acknowledge that the main agent may be Codex: when the main agent is
`claude`, `/ptp:apply` SHALL implement via the Claude Agent subagent, and when it is `codex`,
`/ptp:apply` SHALL perform the implementation via the write-capable Codex main run.

`/ptp:effort` apply mode SHALL emit its **line 1** `{model}.{effort}` in the unchanged
`haiku`/`sonnet`/`opus` vocabulary and SHALL also write a **line 2** Codex recommendation
(`{codex-model}--{codex-effort}`, per the `effort-rubric` capability) — both **irrespective of
`roles.main`**, so `effort.md` is two lines and byte-identical under either role. `/ptp:effort` SHALL NOT
resolve `roles.main` in apply mode.

When `roles.main` resolves to `codex`, `/ptp:apply` (via the read-from-`effort.md` target) SHALL source
the Codex runtime model and reasoning effort from **line 2** when present and parseable — a non-empty
model component becoming `-m <model>`, a blank one omitting `-m`, and the effort becoming
`-c model_reasoning_effort=<effort>`. Line 2 SHALL be **preferred** over any command-tier/config default,
mirroring how the `claude` direction prefers line 1 over a session default; when line 2 is absent or
unparseable, `/ptp:apply` SHALL fall back to the Codex main direction's own command-tier/config
resolution. When line 1 is `xhigh` and line 2 is the capped `high`, the arm MAY weave an optional soft
escalation prompt hint into the piped prompt, using the existing soft-hint mechanism and adding no runtime
dial.

This overturns, **for apply mode**, the former invariant that a Codex apply's reasoning effort came
**solely** from `codex.reasoningEffort` and that `effort.md` was never derived into
`-c model_reasoning_effort`. The **fix-mode** Codex direction is unaffected (it writes no `effort.md`;
its recommendation stays a prompt hint, its effort still solely from `codex.reasoningEffort`);
`commands/effort.md` SHALL cross-reference the two so they do not read as a contradiction.

#### Scenario: Default apply is unchanged

- **WHEN** `roles.main` resolves to `claude` and `/ptp:apply` runs
- **THEN** `/ptp:apply` implements via the Claude Agent subagent at line 1's `{model}.{effort}`,
  unchanged

#### Scenario: Codex main agent implements via Codex

- **WHEN** `roles.main` resolves to `codex` and `/ptp:apply` runs
- **THEN** the implementation is performed by the write-capable Codex main run

#### Scenario: Codex main agent sources model and effort from the effort.md Codex line

- **WHEN** `roles.main` resolves to `codex`, `/ptp:apply` runs for a change whose `effort.md` line 2 reads
  `gpt-5.1-codex--high`
- **THEN** the write-capable Codex main run uses `-m gpt-5.1-codex` and
  `-c model_reasoning_effort=high`, taken from line 2 in preference to any command-tier default

#### Scenario: Missing Codex line falls back to the command-tier default

- **WHEN** `roles.main=codex` and `effort.md` has no parseable line 2
- **THEN** `/ptp:apply` falls back to the Codex main direction's own command-tier/config model and effort
  resolution, and notes nothing was taken from `effort.md`

#### Scenario: The effort file is identical under either role

- **WHEN** `/ptp:effort` runs for the same change once with `roles.main=claude` and once with
  `roles.main=codex`
- **THEN** both runs write the same two-line file (line 1 Claude, line 2 Codex), and neither resolves
  `roles.main`

#### Scenario: The codex runtime invariant is unaffected

- **WHEN** a fix recommendation is produced with `roles.main=codex` and `codex.reasoningEffort` is
  `medium`
- **THEN** it writes no `effort.md`, is used only as an optional prompt hint, and the Codex fix runtime
  `-c model_reasoning_effort` value stays `medium` from `codex.reasoningEffort` — the apply-mode
  line-2 mechanism does not touch the fix-mode runtime invariant
