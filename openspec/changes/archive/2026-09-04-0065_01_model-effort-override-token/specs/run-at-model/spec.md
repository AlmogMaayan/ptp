# run-at-model — spec delta (0065_01)

## ADDED Requirements

### Requirement: analyze honors the caller-side model: override token

`/ptp:analyze` SHALL accept the optional `model:<model>.<effort>` override token defined by the
existing "ptp-run-at-model accepts an optional caller-side model: override token" requirement,
recognized anywhere in its raw argument (subject) text. When present and valid, the resolved target
for that invocation SHALL be the override literal instead of `opus.high`, applied to `/ptp:analyze`'s
single `ptp-run-at-model` main run. When absent, the main run SHALL run at `opus.high` exactly as
before this requirement's addition.

The `model:` token SHALL be parsed and stripped in the **outer session** of
`skills/ptp-analyze/SKILL.md`'s `## Run at model` dispatch — the owning-skill body that executes in
`/ptp:analyze`'s outer session — per `ptp-run-at-model`'s "Strip-before-use ordering", **before** the
`ptp-branch-guard` preamble, so an invalid or duplicate token STOPs before any branch is cut or any
main run is spawned and the subject-derived branch name is never contaminated by the token. Because
`/ptp:analyze` has no guaranteed-abort precondition ahead of it, the `model:` parse SHALL be its
**first** outer-session step. The parse-and-strip SHALL NOT be carried by `commands/analyze.md`, which
stays a thin front door; the main run SHALL receive the token-stripped subject text.

`skills/ptp-analyze/SKILL.md` SHALL **reference** the `ptp-run-at-model` "Optional caller-side
`model:` override token" section for the token's grammar, validation, and refusal contract and SHALL
NOT restate it, and SHALL pass the already-resolved target (`opus.high` by default, or the valid
override) to its single `ptp-run-at-model` invocation rather than a hardcoded `opus.high`.
`commands/analyze.md` MAY advertise the token non-normatively — its frontmatter `argument-hint` and a
one-line `## Arguments` pointer to the owning skill — without restating the grammar or any dispatch
policy.

The `ptp-run-at-model` skill's documentation of the override mechanism SHALL enumerate `/ptp:analyze`
(and its skill `skills/ptp-analyze`) among the supporting callers, alongside `/ptp:brainstorm`,
`/ptp:prd`, `/ptp:brainstorm-full`, and `/ptp:prd-full`.

#### Scenario: Analyze runs at opus.high without a token

- **WHEN** the user runs `/ptp:analyze "<subject>"` with no `model:` override token
- **THEN** the single `ptp-run-at-model` main run executes at `opus.high`, byte-identical to the
  behavior before this requirement

#### Scenario: Analyze honors a valid model: override

- **WHEN** the user runs `/ptp:analyze model:fable.high "<subject>"`
- **THEN** the outer session parses and strips the `model:fable.high` token before the branch guard,
  and the main run executes at `fable.high` instead of `opus.high` against the token-stripped subject

#### Scenario: Analyze refuses an invalid model: token before any spawn or branch cut

- **WHEN** the user runs `/ptp:analyze model:gpt5.high "<subject>"` (an unrecognized model), or an
  argument carrying more than one `model:` candidate
- **THEN** the command STOPs in the outer session reporting the offending candidate(s) and the valid
  model/effort enums, without cutting a branch or spawning the main run — and it does NOT silently
  fall back to `opus.high`

#### Scenario: Analyze references rather than restates the token contract

- **WHEN** `skills/ptp-analyze/SKILL.md` documents the `model:` override, or `commands/analyze.md`
  advertises it
- **THEN** the skill references the `ptp-run-at-model` "Optional caller-side `model:` override token"
  section for the grammar, validation, and refusal contract and does not restate that grammar, and the
  command file restates no grammar or dispatch policy — keeping the contract single-sourced

#### Scenario: Supporting-callers enumeration lists analyze

- **WHEN** a reader consults `ptp-run-at-model`'s "Optional caller-side `model:` override token"
  section for which commands support the token
- **THEN** the enumeration lists `/ptp:analyze` (and its skill `skills/ptp-analyze`) alongside
  `/ptp:brainstorm`, `/ptp:prd`, `/ptp:brainstorm-full`, and `/ptp:prd-full`
