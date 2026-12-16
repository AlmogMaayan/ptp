# run-at-model Specification

## ADDED Requirements

### Requirement: Adopt run-at-model in the opus.high brainstorm commands

`/ptp:brainstorm` and `/ptp:brainstorm-only` SHALL run their brainstorm work via `ptp-run-at-model` at
`opus.high`, instead of running it at the in-session model. Their existing behavior, persisted outputs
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
ONLY outer-session precondition SHALL be the branch guard. Neither command's brainstorm work spawns an
Agent or launches a Workflow — it invokes `superpowers:brainstorming` as an inline Skill call — so the
subagent's own branch-guard check SHALL be a no-op that does not launch `ptp-branch-prep`.

#### Scenario: brainstorm runs at opus.high without asking to switch

- **WHEN** the user runs `/ptp:brainstorm` while the session is on a different model/effort
- **THEN** the brainstorm work (load context, Superpowers brainstorming, options + recommendation,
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
  spawns the `opus.high` subagent, whose own branch-guard check is a no-op that does not launch
  `ptp-branch-prep`

#### Scenario: brainstorm-only is epic-less with only the branch guard outer

- **WHEN** the user runs `/ptp:brainstorm-only`
- **THEN** the outer session runs only the `ptp-branch-guard` preamble (no change-id allocation, because
  the command is epic-less), and the brainstorm work — including persisting
  `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` — runs in the `opus.high` subagent
