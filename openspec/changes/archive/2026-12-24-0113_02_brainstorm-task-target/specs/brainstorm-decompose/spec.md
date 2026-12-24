## MODIFIED Requirements

### Requirement: brainstorm-decompose runs three outer-session beats, swapping the per-slice writer

`/ptp:brainstorm-decompose` SHALL reuse `/ptp:plan-multiple`'s three-beat structure, citing the
shared machinery rather than restating it:

1. **Beat 1 — outer session:** parse and strip any direct-invocation `parallel:on|off` token per the
   `ptp-parallel-fanout` grammar, allocate one fresh epic via `ptp-change-selector` §4 — or, for an
   epic container id, allocate none — run the `ptp-branch-guard` preamble once, and gather read-only
   input. An existing change id/folder, including a container, SHALL be read as decompose input only
   and SHALL NOT be modified or deleted.
2. **Beat 2 — one `ptp-run-at-model` main run at the `opus.high` target:** an autonomous decompose
   brainstorm via `ptp-brainstorming`, then a split-or-fall-back decision, ending in the structured
   return below. Beat 2 SHALL perform no per-slice work and SHALL delete nothing. On a fresh split
   its one write SHALL be the new epic container's `brainstorm.md`, made before any member starts.
3. **Beat 3 — outer session:** one `/ptp:brainstorm` main run per slice, joined, then the report.

Each beat-3 member SHALL be exactly one `ptp-run-at-model` main run started by the outer session, at
its own target (or the `codex.model`/`codex.reasoningEffort` equivalent), running
`/ptp:brainstorm`'s steps **inline** in its own context. The member prompt SHALL carry the slice id
(fully-formed, so `/ptp:brainstorm` preserves it), its scope paragraph, its dependency notes, the
epic container id as read-only context when one exists, and the directives to run inline, invoke
`ptp-run-at-model` for nothing, start no further main run, treat its `ptp-branch-guard` check as a
no-op and not launch `ptp-branch-prep`, and not run `/ptp:plan` or `/ptp:apply`. Because the input
is never modified or deleted, the command SHALL carry **no** re-cut mode, **no** preserve/delete
step, and **no** guaranteed-abort STOP.

#### Scenario: Per-slice brainstorms run in the outer session

- **WHEN** `/ptp:brainstorm-decompose` reaches per-slice brainstorming
- **THEN** the runs are started by the outer session, one `/ptp:brainstorm` main run per slice, rather
  than by the beat-2 subagent — so no member is a second nesting level

#### Scenario: An existing input folder is never deleted

- **WHEN** `/ptp:brainstorm-decompose` is given an existing change id whose folder holds artifacts
- **THEN** that folder is read as decompose input only and is neither modified nor deleted, and the
  slices are written into freshly allocated `XXXX_NN_` folders

#### Scenario: Each member runs at its own target

- **WHEN** no `models.brainstorm` entry is set and two slices score `sonnet.high` and `opus.high`
- **THEN** their members run at those two targets, and each target line starts with its slice id
