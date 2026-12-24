## ADDED Requirements

### Requirement: Brainstorm writing runs are scored runs

*Scored target* in `family-default-target.md` SHALL list, at the brainstorm stage, the main run of `/ptp:brainstorm` and of `/ptp:brainstorm-only`, Phase A of `ptp-brainstorm-full`, and each `/ptp:brainstorm-decompose` member.  The audit table SHALL name them in its scored-run row, and keep Phase B of `ptp-brainstorm-full` in the `opus.high` row.  Beat 2 of `/ptp:brainstorm-decompose` SHALL NOT be scored.

#### Scenario: The task sets the target

- **WHEN** no token and no valid `models.brainstorm` entry is set, and the request of `/ptp:brainstorm` scores `sonnet.high`
- **THEN** its main run is spawned at `sonnet.high`, after a printed target line whose source is the score

#### Scenario: A brainstorm review is not scored

- **WHEN** `/ptp:review-brainstorm 0091_01_add-export` runs with no valid `models.brainstorm` entry
- **THEN** it runs at `opus.high`

### Requirement: Brainstorm scoring has a fixed place in the flow

When a score is needed, `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:brainstorm-full` and `/ptp:full` Phase 0 SHALL score after any change id is settled and before the branch guard, and each `/ptp:brainstorm-decompose` member SHALL be scored on its own, after beat 2 returns and before the first member starts.  For members this SHALL take precedence over the "once, before any spawn" rule of *Family commands resolve their default target from the family config entry*.

#### Scenario: An invalid token stops before scoring

- **WHEN** `/ptp:brainstorm model:gpt5.high <request>` runs
- **THEN** the command STOPs, and nothing is scored or allocated

#### Scenario: Members get different targets

- **WHEN** beat 2 returns a small settled slice and a clear data-migration slice, and no valid entry is set
- **THEN** the first member runs at `sonnet.high`, and the second at `opus.high` or `opus.xhigh`

## MODIFIED Requirements

### Requirement: Adopt run-at-model in the opus.high brainstorm commands

`/ptp:brainstorm` and `/ptp:brainstorm-only` SHALL run their brainstorm work via `ptp-run-at-model` at
the `brainstorm` family target, scored when nothing pins it (for `/ptp:brainstorm`, overridable
per the `model:` override paragraph below), instead of running it at the in-session model. Their existing behavior, persisted outputs
(`openspec/changes/<id>/brainstorm.md` for `brainstorm`; `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`
for `brainstorm-only`), and STOP semantics SHALL be preserved — only the executing model changes, plus
the interactive→autonomous rewrite below.

Because the `ptp-run-at-model` subagent is non-interactive, each command's interactive
clarifying-question step (`brainstorm` step 4 / `brainstorm-only` step 3, "Ask only the clarifying
questions you truly need… Use AskUserQuestion…") SHALL be rewritten to **autonomous-assumption mode**:
the subagent SHALL NOT use AskUserQuestion and SHALL NOT pause to ask the user clarifying questions;
where a real choice exists it SHALL make a reasonable assumption, proceed, and document that assumption
inline in the brainstorm — mirroring `/ptp:plan`'s autonomous, no-clarifying-questions contract.

For both commands the `ptp-branch-guard` preamble ("Branch safety (first step)") SHALL run in the outer
session before the subagent is spawned (both are write-capable). For `/ptp:brainstorm` the step-1
change-id allocation SHALL also run in the outer session (it is cheap and the branch guard reads the
allocated id to name the branch). `/ptp:brainstorm-only` is epic-less and allocates no change id, so its
ONLY outer-session write precondition SHALL be the branch guard. Neither command's brainstorm work spawns an
Agent or launches a Workflow — it invokes `ptp-brainstorming` as an inline Skill call under both `tdd-plugin` values — so the
subagent's own branch-guard check SHALL be a no-op that does not launch `ptp-branch-prep`.

**`/ptp:brainstorm` SHALL additionally accept an optional `model:<model>.<effort>` override token**,
recognized anywhere in its raw argument text, per the "ptp-run-at-model accepts an optional caller-side
`model:` override token" requirement below. When present and valid, the resolved target for this
invocation SHALL be the override; when absent, the target SHALL be the resolved default. The token SHALL be parsed and stripped from
the argument text **before** step 1's change-id derivation, so it never contaminates the derived
`<desc>`. `/ptp:brainstorm-only` is out of scope for this override.

#### Scenario: brainstorm runs at opus.high without asking to switch

- **WHEN** the user runs `/ptp:brainstorm` with no `model:` override token, no valid `models.brainstorm` entry and
  a request whose signals are unclear, while the session is on a different model/effort
- **THEN** the brainstorm work (load context, `ptp-brainstorming`, options + recommendation,
  persisting `openspec/changes/<id>/brainstorm.md`) runs in an `opus.high` subagent and the user is not
  prompted to switch the session model

#### Scenario: the brainstorm subagent runs autonomously instead of asking clarifying questions

- **WHEN** the `/ptp:brainstorm` or `/ptp:brainstorm-only` subagent reaches a point where it would
  previously have asked the user a clarifying question (via AskUserQuestion or in prose)
- **THEN** it does NOT prompt the user; instead it makes a reasonable assumption, proceeds, and documents
  that assumption inline in the persisted brainstorm — matching `/ptp:plan`'s autonomous contract

#### Scenario: brainstorm outer branch guard and id allocation run before the spawn

- **WHEN** the user runs `/ptp:brainstorm` while HEAD is on `master`
- **THEN** the outer session settles the step-1 change-id allocation and cuts the feature branch via
  `ptp-branch-guard` first (launching the `ptp-branch-prep` workflow in the outer session), and only then
  spawns the resolved-target subagent (the resolved default, or the valid `model:` override), whose own
  branch-guard check is a no-op that does not launch `ptp-branch-prep`

#### Scenario: brainstorm-only is epic-less with only the branch guard outer

- **WHEN** the user runs `/ptp:brainstorm-only`
- **THEN** the outer session resolves the target, then runs the `ptp-branch-guard` preamble (no change-id allocation, because
  the command is epic-less), and the brainstorm work — including persisting
  `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` — runs in the resolved-target subagent

#### Scenario: brainstorm honors a valid model: override

- **WHEN** the user runs `/ptp:brainstorm model:fable.high <request>`
- **THEN** the outer session parses and strips the `model:fable.high` token before deriving the
  change id, and the brainstorm work runs in a `fable` subagent with the `high` effort directive
  instead of the resolved default

#### Scenario: brainstorm refuses an invalid model: token

- **WHEN** the user runs `/ptp:brainstorm model:gpt5.high <request>` (an unrecognized model name)
- **THEN** the command STOPs in the outer session reporting the offending token and the valid model/
  effort enums, without cutting a branch, allocating a change id, or spawning a subagent

### Requirement: brainstorm-full honors the caller-side model: override token

`/ptp:brainstorm-full` SHALL accept the optional `model:<model>.<effort>` override token defined by the
existing "ptp-run-at-model accepts an optional caller-side model: override token" requirement,
recognized anywhere in its raw argument text. When present and valid, the override literal SHALL be
the target of **both** the Phase A (brainstorm) and Phase B (review) `ptp-run-at-model` invocations. When
absent, both SHALL take a valid `models.brainstorm` entry; without one, Phase A SHALL be a scored run and
Phase B SHALL run at `opus.high`.

The `model:` token SHALL be parsed and stripped in `commands/brainstorm-full.md`'s outer session, per
`ptp-run-at-model`'s "Strip-before-use ordering", **before** the change-id allocation and **before** the
branch guard — so the token never contaminates the derived `<desc>` and an invalid or duplicate token
STOPs before any change id is allocated, any branch is cut, or any subagent is spawned. The `codex.mode`
`required`-with-no-`codex` guaranteed abort SHALL remain the first precondition; the `model:` parse SHALL
be evaluated after it and before the change-id allocation.

`commands/brainstorm-full.md` and `skills/ptp-brainstorm-full/SKILL.md` SHALL **reference** the
`ptp-run-at-model` "Optional caller-side `model:` override token" section for the token's grammar,
validation, and refusal contract and SHALL NOT restate it. `skills/ptp-brainstorm-full/SKILL.md` SHALL
document a `target` input for Phase A and a `review-target` input for Phase B (each a `<model>.<effort>`
literal with its source, resolved once by the outer session), SHALL consume both without re-parsing a `model:` token or
scoring, and SHALL run each phase at its own input.

The `ptp-run-at-model` skill's documentation of the override mechanism SHALL enumerate `/ptp:brainstorm-full`
(and its skill `skills/ptp-brainstorm-full`) among the supporting callers, alongside `/ptp:brainstorm`.

#### Scenario: brainstorm-full runs both phases at opus.high without a token

- **WHEN** the user runs `/ptp:brainstorm-full <request>` with no `model:` override token and no valid
  `models.brainstorm` entry, and the request's signals are unclear
- **THEN** both Phase A (brainstorm) and Phase B (review) run at `opus.high` via `ptp-run-at-model`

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
  alongside `/ptp:brainstorm`

#### Scenario: Only the brainstorm phase is scored

- **WHEN** no token and no valid `models.brainstorm` entry is set, and the request scores `sonnet.high`
- **THEN** Phase A runs at `sonnet.high`, Phase B runs at `opus.high`, and both targets are printed
