# run-at-model — spec delta (0030_02)

## ADDED Requirements

### Requirement: prd-full honors the caller-side model: override token

`/ptp:prd-full` SHALL accept the optional `model:<model>.<effort>` override token defined by the existing
"ptp-run-at-model accepts an optional caller-side model: override token" requirement, recognized
anywhere in its raw argument text. When present and valid, the resolved target for that invocation SHALL
be the override literal instead of `opus.high`, and that one resolved target SHALL apply **uniformly to
every targeted epic** across both Phase A (author) and Phase B (review) `ptp-run-at-model` invocations —
including every epic of a multi-epic selector, whose author→gate→review cycles all run at the same
resolved target. When absent, both phases SHALL run at `opus.high` for every epic exactly as before this
requirement's addition.

The `model:` token SHALL be parsed and stripped in `commands/prd-full.md`'s outer session, per
`ptp-run-at-model`'s "Strip-before-use ordering", **before** the epic-selector resolution / projection
and **before** the branch guard — so the token never contaminates the selector classification or the
derived branch name, and an invalid or duplicate token STOPs before the selector is resolved, before any
branch is cut, and before any subagent is spawned. The `codex.mode` `required`-with-no-`codex` guaranteed
abort SHALL remain the first precondition; the `model:` parse SHALL be evaluated after it and before the
epic-selector resolution.

`commands/prd-full.md` and `skills/ptp-prd-full/SKILL.md` SHALL **reference** the `ptp-run-at-model`
"Optional caller-side `model:` override token" section for the token's grammar, validation, and refusal
contract and SHALL NOT restate it. `skills/ptp-prd-full/SKILL.md` SHALL document a `target` input (a
`<model>.<effort>` literal, `opus.high` by default, resolved once by the command's outer session and
reused for every epic), SHALL consume that already-resolved target without re-parsing a `model:` token,
and SHALL run both phases at that resolved target rather than a hardcoded `opus.high`.

The `ptp-run-at-model` skill's documentation of the override mechanism SHALL enumerate `/ptp:prd-full`
(and its skill `skills/ptp-prd-full`) among the supporting callers, alongside `/ptp:brainstorm`,
`/ptp:prd`, and `/ptp:brainstorm-full`.

#### Scenario: prd-full runs both phases at opus.high without a token

- **WHEN** the user runs `/ptp:prd-full <selector>` with no `model:` override token
- **THEN** every targeted epic's Phase A (author) and Phase B (review) run at `opus.high` via
  `ptp-run-at-model`, byte-identical to the behavior before this requirement

#### Scenario: prd-full honors a valid model: override across both phases and every epic

- **WHEN** the user runs `/ptp:prd-full model:sonnet.medium <selector>` (single- or multi-epic)
- **THEN** the outer session parses and strips the `model:sonnet.medium` token before resolving the epic
  selector and before the branch guard, and every targeted epic's Phase A and Phase B run at
  `sonnet.medium` instead of `opus.high`

#### Scenario: prd-full refuses an invalid model: token before any resolution, spawn, or branch cut

- **WHEN** the user runs `/ptp:prd-full model:opus <selector>` (missing effort), an unrecognized model,
  or an argument carrying more than one `model:` candidate
- **THEN** the command STOPs in the outer session reporting the offending candidate(s) and the valid
  model/effort enums, without resolving the epic selector, cutting a branch, or spawning a subagent — and
  it does NOT silently fall back to `opus.high`

#### Scenario: prd-full references rather than restates the token contract

- **WHEN** `commands/prd-full.md` or `skills/ptp-prd-full/SKILL.md` documents the `model:` override
- **THEN** it references the `ptp-run-at-model` "Optional caller-side `model:` override token" section
  for the grammar, validation, and refusal contract and does not restate that grammar, keeping the
  contract single-sourced

#### Scenario: Supporting-callers enumeration lists prd-full

- **WHEN** a reader consults `ptp-run-at-model`'s "Optional caller-side `model:` override token" section
  for which commands support the token
- **THEN** the enumeration lists `/ptp:prd-full` (and its skill `skills/ptp-prd-full`) alongside
  `/ptp:brainstorm`, `/ptp:prd`, and `/ptp:brainstorm-full`
