# run-at-model — spec delta (0029_01)

Reference-only update: the `run-at-model` capability is **NOT** renamed — "run" here means the
generic *execute-at-a-model* mechanism (used by plan/review/prd/brainstorm at `opus.high`), not the
apply phase. Only its illustrative cross-references to the renamed full-run script/skill change
(`workflows/ptp-full-run.js` → `workflows/ptp-full-apply.js`; `ptp-full-run` → `ptp-full-apply`). No
behavior change.

## MODIFIED Requirements

### Requirement: Effort is injected as a prompt directive, not a parameter

When the main agent is `claude`, because the Agent tool has no effort parameter, the skill SHALL
inject the effort as a prompt directive in the subagent prompt, mapping the effort token to a
deliberation instruction that mirrors `workflows/ptp-full-apply.js` `effortDirective` (`xhigh`,
`high`, `medium`, `low`, and an unknown value falling back to the `high` directive). When the main
agent is `codex`, the skill SHALL instead source the reasoning effort from `codex.reasoningEffort`
(resolved by `ptp-codex-mode`) and MAY add a soft effort prompt hint to the piped prompt, rather
than injecting the `effortDirective` into a Claude Agent-tool subagent prompt. The skill SHALL
document that effort is a soft hint in both directions — the `claude` prompt directive and the
`codex` `codex.reasoningEffort` runtime setting plus optional prompt hint both influence, but never
hard-guarantee, the model's deliberation.

#### Scenario: Effort token maps to a directive

- **WHEN** the main agent is `claude` and the resolved effort is `high`
- **THEN** the subagent prompt includes the `high` deliberation directive (think carefully about
  interactions and edge cases before each edit)

#### Scenario: Each known effort token maps to its exact directive

- **WHEN** the main agent is `claude` and the resolved effort is `xhigh`, `high`, `medium`, or `low`
- **THEN** the subagent prompt includes, respectively: for `xhigh` "reason explicitly about
  invariants, edge cases, and failure modes before every edit; prefer correctness over speed."; for
  `high` "think carefully about interactions and edge cases before each edit."; for `medium` "apply
  normal care; verify each task before moving on."; for `low` "move directly on the obvious
  implementation." — matching `workflows/ptp-full-apply.js` `effortDirective` verbatim

#### Scenario: Unknown effort falls back

- **WHEN** the main agent is `claude` and the resolved effort token is not one of
  `xhigh`/`high`/`medium`/`low`
- **THEN** the subagent prompt includes the `high` directive as the fallback

#### Scenario: Codex effort comes from codex.reasoningEffort

- **WHEN** the main agent is `codex`
- **THEN** the skill sources the reasoning effort from `codex.reasoningEffort` (resolved by
  `ptp-codex-mode`), optionally adding a soft effort prompt hint, rather than injecting the
  `ptp-full-apply.js` `effortDirective` into a Claude Agent-tool subagent prompt

### Requirement: Adopt run-at-model in /ptp:apply at the change's effort.md model/effort

`/ptp:apply` SHALL run its implementation work via `ptp-run-at-model` using the **read-from-`effort.md`**
target, so the apply work runs at the model and effort recommended by the change's own `effort.md`
(line 1 `{model}.{effort}`) rather than at the session's incidental model/effort. When the selector
resolves to **more than one change**, `/ptp:apply` SHALL run a **separate** `ptp-run-at-model` invocation
**per change**, in ascending story order, **sequentially** — one change fully applied before the next —
so each change runs at **its own** `effort.md` model/effort. The selector resolution
(`ptp-change-selector`) and the `ptp-branch-guard` preamble SHALL run in the **outer session** before any
subagent spawns (a subagent cannot launch the `ptp-branch-prep` workflow). All of `/ptp:apply`'s existing
discipline — TDD, one-task-at-a-time sequencing, checking a task `[x]` only after it is verified,
start-of-run re-validation, final verification, and the never-archive hard rule — SHALL be preserved;
the subagent SHALL ALSO never commit (apply defers commit to deploy, as `ptp-full-apply` instructs its
apply agent). Only the execution model changes (the per-task work now runs inside the effort.md-driven
subagent).

#### Scenario: Single change runs at its effort.md target

- **WHEN** the user runs `/ptp:apply <id>` for a change whose `effort.md` line 1 is `sonnet.high`
- **THEN** the outer session resolves the id and runs the branch guard, then invokes `ptp-run-at-model`
  with the read-from-`effort.md` target for that change, which spawns one foreground subagent at the
  `sonnet` model with the `high` effort directive to run the apply per-task protocol for that change

#### Scenario: Multi-change selector spawns a separate subagent per change sequentially

- **WHEN** the user runs `/ptp:apply epic:0007` and the epic resolves to `0007_01_*` (`effort.md`
  `sonnet.medium`) and `0007_02_*` (`effort.md` `opus.xhigh`)
- **THEN** `/ptp:apply` applies `0007_01_*` first in a `sonnet.medium` subagent, fully completes it
  (tasks checked + final verification), and only then applies `0007_02_*` in a separate `opus.xhigh`
  subagent — one subagent per change, in ascending story order

#### Scenario: Missing or unparseable effort.md defaults to opus.high noted

- **WHEN** `/ptp:apply` runs for a change whose `effort.md` is missing or whose line 1 is not a
  parseable `{model}.{effort}`
- **THEN** the apply work runs in a subagent at `opus.high` and the defaulting is noted, behaving exactly
  like `ptp-full-apply`'s missing-`effort.md` handling — never crashing and never stopping on it
