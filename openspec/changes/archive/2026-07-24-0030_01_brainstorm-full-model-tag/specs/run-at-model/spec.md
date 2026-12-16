# run-at-model — spec delta (0030_01)

## ADDED Requirements

### Requirement: brainstorm-full honors the caller-side model: override token

`/ptp:brainstorm-full` SHALL accept the optional `model:<model>.<effort>` override token defined by the
existing "ptp-run-at-model accepts an optional caller-side model: override token" requirement,
recognized anywhere in its raw argument text. When present and valid, the resolved target for that
invocation SHALL be the override literal instead of `opus.high`, and that one resolved target SHALL apply
to **both** Phase A (brainstorm) and Phase B (review) `ptp-run-at-model` invocations. When absent, both
phases SHALL run at `opus.high` exactly as before this requirement's addition.

The `model:` token SHALL be parsed and stripped in `commands/brainstorm-full.md`'s outer session, per
`ptp-run-at-model`'s "Strip-before-use ordering", **before** the change-id allocation and **before** the
branch guard — so the token never contaminates the derived `<desc>` and an invalid or duplicate token
STOPs before any change id is allocated, any branch is cut, or any subagent is spawned. The `codex.mode`
`required`-with-no-`codex` guaranteed abort SHALL remain the first precondition; the `model:` parse SHALL
be evaluated after it and before the change-id allocation.

`commands/brainstorm-full.md` and `skills/ptp-brainstorm-full/SKILL.md` SHALL **reference** the
`ptp-run-at-model` "Optional caller-side `model:` override token" section for the token's grammar,
validation, and refusal contract and SHALL NOT restate it. `skills/ptp-brainstorm-full/SKILL.md` SHALL
document a `target` input (a `<model>.<effort>` literal, `opus.high` by default, resolved once by the
command's outer session), SHALL consume that already-resolved target without re-parsing a `model:`
token, and SHALL run both phases at that resolved target rather than a hardcoded `opus.high`.

The `ptp-run-at-model` skill's documentation of the override mechanism SHALL enumerate `/ptp:brainstorm-full`
(and its skill `skills/ptp-brainstorm-full`) among the supporting callers, alongside `/ptp:brainstorm`
and `/ptp:prd`.

#### Scenario: brainstorm-full runs both phases at opus.high without a token

- **WHEN** the user runs `/ptp:brainstorm-full <request>` with no `model:` override token
- **THEN** both Phase A (brainstorm) and Phase B (review) run at `opus.high` via `ptp-run-at-model`,
  byte-identical to the behavior before this requirement

#### Scenario: brainstorm-full honors a valid model: override across both phases

- **WHEN** the user runs `/ptp:brainstorm-full model:fable.high <request>`
- **THEN** the outer session parses and strips the `model:fable.high` token before allocating the change
  id and before the branch guard, and both Phase A and Phase B run at `fable.high` instead of `opus.high`

#### Scenario: brainstorm-full refuses an invalid model: token before any spawn or branch cut

- **WHEN** the user runs `/ptp:brainstorm-full model:gpt5.high <request>` (an unrecognized model), or an
  argument carrying more than one `model:` candidate
- **THEN** the command STOPs in the outer session reporting the offending candidate(s) and the valid
  model/effort enums, without allocating a change id, cutting a branch, or spawning a subagent — and it
  does NOT silently fall back to `opus.high`

#### Scenario: brainstorm-full references rather than restates the token contract

- **WHEN** `commands/brainstorm-full.md` or `skills/ptp-brainstorm-full/SKILL.md` documents the `model:`
  override
- **THEN** it references the `ptp-run-at-model` "Optional caller-side `model:` override token" section
  for the grammar, validation, and refusal contract and does not restate that grammar, keeping the
  contract single-sourced

#### Scenario: Supporting-callers enumeration lists brainstorm-full

- **WHEN** a reader consults `ptp-run-at-model`'s "Optional caller-side `model:` override token" section
  for which commands support the token
- **THEN** the enumeration lists `/ptp:brainstorm-full` (and its skill `skills/ptp-brainstorm-full`)
  alongside `/ptp:brainstorm` and `/ptp:prd`
