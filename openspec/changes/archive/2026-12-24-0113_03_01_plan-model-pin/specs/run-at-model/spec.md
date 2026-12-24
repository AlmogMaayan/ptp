## ADDED Requirements

### Requirement: A models.plan entry pins every planning run

The *plan target* is the target of steps 2-6 of `/ptp:plan` and of each `/ptp:plan-multiple` member.  It SHALL be a valid `models.plan` entry, else the built-in plan target.

The entry SHALL be read and validated as a `models.<family>` entry is, before the branch guard, and SHALL NOT count as a downgrade.  No `model:` token SHALL be added.  `family-default-target.md` SHALL own the rule.

#### Scenario: A valid entry pins every member

- **WHEN** `models.plan` is `opus.xhigh` and `/ptp:plan-multiple` starts three members
- **THEN** each member runs at `opus.xhigh`

#### Scenario: An invalid layer leaves the earlier value

- **WHEN** the user layer sets `models.plan` to `sonnet.high` and the project layer sets it to `opus`
- **THEN** `/ptp:plan` runs at `sonnet.high` and does not stop

### Requirement: The built-in plan target applies without a valid entry

When no layer holds a valid `models.plan`, the plan target SHALL be the built-in `opus.high`.

#### Scenario: No entry keeps opus.high

- **WHEN** no layer sets `models.plan` and `/ptp:plan` runs
- **THEN** it prints `target: opus.high (built-in)` and runs at `opus.high`

#### Scenario: An invalid entry falls through

- **WHEN** the only `models.plan` value is `opus`
- **THEN** `/ptp:plan` runs at `opus.high` and does not stop

### Requirement: Planning prints its target and keeps opus.high for Codex

`/ptp:plan` and `/ptp:plan-multiple` SHALL print the target of each main run by the printing rule of `family-default-target.md`.  A member's line SHALL start with its slice id.

Under `main=codex`, planning runs SHALL ignore `models.plan` and pass the literal `opus.high`, which selects the Codex judgment tier.

#### Scenario: A pinned plan names its key

- **WHEN** `models.plan` is `sonnet.high` and `/ptp:plan` runs
- **THEN** it prints `target: sonnet.high (models.plan)` before the spawn

#### Scenario: The decompose run is not pinned

- **WHEN** `models.plan` is `sonnet.high` and `/ptp:plan-multiple` starts beat 2
- **THEN** it prints `target: opus.high (built-in)`, and beat 2 runs at `opus.high`

#### Scenario: A Codex plan prints the Codex values

- **WHEN** `main` is `codex`, `models.plan` is `sonnet.high` and only `codex.judgment.model` is set
- **THEN** the caller target is `opus.high`, and the line names that Codex model and `codex-default` as the effort

## MODIFIED Requirements

### Requirement: Adopt run-at-model in the opus.high plan commands

`/ptp:plan` and `/ptp:plan-multiple` SHALL run their work via `ptp-run-at-model`, never the session
model: beat 2 at `opus.high`, planning at the *plan target*. Their existing autonomous end-to-end behavior, required
outputs (`proposal.md`, `tasks.md`, spec deltas, `effort.md`, and `design.md` when the compact artifact
contract's conditional test is met, for `plan`; the per-slice plans for `plan-multiple`), validation, and
STOP semantics SHALL be preserved — only the executing model changes. `tldr.md` SHALL NOT be among the
required outputs: `/ptp:plan` writes one, but a missing one is only an advisory.
For both commands the `ptp-branch-guard` preamble SHALL run in the outer session before the subagent is
spawned (both commands are write-capable). For `/ptp:plan-multiple` the **"implementation already
started" STOP** (a guaranteed abort triggered by a checked task or matching implementation diff on the
target monolithic change) SHALL run in the outer session before the subagent is spawned, and on that
abort it SHALL NOT spawn the subagent. Because `/ptp:plan-multiple` invokes the
`ptp:plan` skill once per slice, that per-slice delegation, when it runs inside the spawned subagent,
SHALL be performed as an **inline Skill invocation in the subagent's own context** and SHALL NOT be
treated as a nested Agent or Workflow spawn.

#### Scenario: plan runs at opus.high without asking to switch

- **WHEN** the user runs `/ptp:plan` while the session is on a different model/effort and the
  plan target is `opus.high`
- **THEN** the planning work (brainstorming and plan-writing, OpenSpec artifact authoring,
  validation, `effort.md`) runs in an `opus.high` subagent and the user is not prompted to
  switch the session model

#### Scenario: plan-multiple branch guard runs before the spawn

- **WHEN** the user runs `/ptp:plan-multiple` while HEAD is on `master`
- **THEN** the outer session cuts the feature branch via `ptp-branch-guard` first (launching the
  `ptp-branch-prep` workflow in the outer session), and only then spawns the `opus.high` subagent, whose
  own branch-guard check is a no-op that does not launch `ptp-branch-prep`

#### Scenario: per-slice plan delegation stays an inline Skill call

- **WHEN** the `plan-multiple` subagent plans each slice by invoking the `ptp:plan` skill
- **THEN** each `ptp:plan` invocation runs inline in the subagent's own context (a Skill invocation) and is
  not a forbidden second nesting level — it is not converted into an Agent or Workflow spawn

#### Scenario: plan-multiple implementation-started STOP aborts in the outer session

- **WHEN** the user runs `/ptp:plan-multiple` against a monolithic change whose implementation has
  already started (a checked task in its `tasks.md`, or a non-empty `git diff` over its surface area)
- **THEN** the outer session STOPs and hands the decision to the user without spawning the `opus.high`
  subagent — the guaranteed abort never spawns

### Requirement: Family commands resolve their default target from the family config entry

The five Claude command families, with the membership that `skills/ptp-config/SKILL.md` owns, SHALL resolve their default target through one rule.  The rule SHALL be stated once, in `skills/ptp-run-at-model/references/family-default-target.md`.  Every consuming site SHALL cite it and SHALL NOT restate it.  The review step inside `/ptp:full-apply` SHALL follow *A valid models.apply-review entry sets every story's review target* instead.

The outer session SHALL resolve the target once, before any spawn, in this order:

1. A valid `model:` token, only for a command that parses one today.
2. The `models.<family>` entry, resolved per the `ptp-workspace` layered configuration contract.  A layer's value SHALL be accepted only when it is a string matching the `model:` token's `<model>.<effort>` grammar exactly.  Any other value SHALL reject that layer for that key only.
3. The built-in target: the scored target for a scored run, per *A scored run takes its built-in target from the task*, else `opus.high`.

Resolving the entry SHALL never throw and SHALL never stop the command.

The `model:` and `codex-model:` token grammars, validation, and wiring SHALL NOT change.  An invalid `model:` token SHALL still refuse.

Under `main=codex` the entry SHALL have no effect.

A fan-out member that runs a family command's steps SHALL be spawned at that family's resolved target.

A target set through the entry is the user's choice, like a `model:` token.  It SHALL NOT count as a downgrade under *Stage targets follow cheapest-model-that-suffices without downgrading judgment*, which SHALL keep governing the built-in targets.

For these family commands, any other requirement that names `opus.high` as the command's default or wrapped target SHALL mean the family default target resolved here.  `opus.high` SHALL remain the built-in last layer of every run that is not scored.

For a `models.<family>` key, the `/ptp:config` editor SHALL cite `family-default-target.md` as the rule that reads it.

`/ptp:plan` and `/ptp:plan-multiple` members SHALL use the *plan target*; `/ptp:review-fix`, `codex-review*` and `backlog-*` SHALL keep their own.  The fix-work carve-out's fix-target evaluation and its `opus.high` fallback SHALL NOT change.

#### Scenario: No entry and no token keeps opus.high

- **WHEN** `/ptp:review-full` runs and no layer sets `models.apply-review`
- **THEN** its main run is spawned at `opus.high`

#### Scenario: A valid entry sets the default

- **WHEN** the project layer sets `models.brainstorm` to `sonnet.high` and `/ptp:brainstorm-only` runs
- **THEN** its main run is spawned at `sonnet.high`

#### Scenario: A token still beats the entry

- **WHEN** `models.analyze` is `sonnet.medium` and `/ptp:analyze` is invoked with `model:fable.high`
- **THEN** its main run is spawned at `fable.high`

#### Scenario: An invalid layer leaves the earlier value

- **WHEN** the user layer sets `models.prompt` to `opus.xhigh` and the workspace layer sets it to `opus`
- **THEN** `/ptp:prompt` runs at `opus.xhigh` and does not stop

#### Scenario: A fan-out member uses its family target

- **WHEN** `models.plan-review` is `sonnet.high` and `/ptp:full` fans out Phase A `review-plan-full` members
- **THEN** each member is spawned at `sonnet.high`

#### Scenario: The config editor describes a models entry as read

- **WHEN** the user selects `models.plan-review` in `/ptp:config`
- **THEN** the editor cites `family-default-target.md` and does not say that no command reads the key

#### Scenario: A non-family command ignores the entries

- **WHEN** `models.plan-review` is `haiku.low` and `/ptp:plan` runs
- **THEN** `/ptp:plan` ignores that entry and runs at its plan target
