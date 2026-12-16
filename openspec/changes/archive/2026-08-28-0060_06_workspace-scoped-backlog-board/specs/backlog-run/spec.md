## ADDED Requirements

### Requirement: The runner binds one workspace root for the whole invocation

`/ptp:backlog-run` SHALL resolve the workspace root **once per invocation** and hold it **fixed for the
whole invocation**, joining the branch guard, the capability preflight verdict, and the `parallel`
posture in the once-per-run set.

The binding SHALL happen **inside precondition 3**, where the `backlog.*` configuration is already
resolved and which cannot be resolved without it. It SHALL add **no** precondition step and **no** new
aborting precondition: the ordered 3a-then-3b pair is unchanged, and no artifact's stated count of
aborting preconditions changes. This slice SHALL NOT reconcile the divergence that already exists
between the count `openspec/specs/backlog-run/spec.md` requires and the sub-step enumeration
`skills/ptp-backlog-run/SKILL.md` states; that divergence predates this slice, is left exactly as
found, and SHALL NOT be treated as licensed or settled by it.

Every act of the invocation SHALL use that one binding: each recomputed store read and its ready-set
computation, each write group, the `runBaseline` snapshot taken at the take, the reconciliation diff,
and each inline `ptp-full` invocation. The runner SHALL NOT re-resolve the workspace root per epic or
per loop iteration, and the mandated per-iteration re-read of the store SHALL NOT be read as licensing
one: that re-read exists to catch a mid-run hand edit to the **store**, whereas re-resolving the
workspace would let a directory change or a config edit arriving between epics repoint the board and
the change-folder anchor mid-loop.

The resolved workspace root SHALL be named in the **preamble** of the pre-run blast-radius
announcement, outside its numbered list; that list SHALL keep exactly its six items in the same order,
and no item SHALL be added, renumbered, or reworded by this requirement. The terminal report SHALL
likewise name the resolved workspace root.

#### Scenario: One binding survives the whole loop

- **WHEN** an invocation processes several epics and the store is re-read before every iteration
- **THEN** every read, write, snapshot, diff, and inline `ptp-full` used the workspace root resolved
  before the first epic, and the runner resolved it exactly once

#### Scenario: The precondition count is unchanged

- **WHEN** the runner's preconditions are inspected after this change
- **THEN** the workspace binding sits inside precondition 3, no step and no aborting precondition was
  added, and every aborting precondition still precedes the branch guard

#### Scenario: The announcement still has six items

- **WHEN** the pre-run announcement is emitted
- **THEN** its preamble names the resolved workspace root and its numbered list carries the same six
  items in the same order
