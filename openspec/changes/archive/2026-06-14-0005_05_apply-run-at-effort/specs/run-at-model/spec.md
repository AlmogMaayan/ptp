# run-at-model Specification

## ADDED Requirements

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
the subagent SHALL ALSO never commit (apply defers commit to deploy, as `ptp-full-run` instructs its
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
  like `ptp-full-run`'s missing-`effort.md` handling — never crashing and never stopping on it
