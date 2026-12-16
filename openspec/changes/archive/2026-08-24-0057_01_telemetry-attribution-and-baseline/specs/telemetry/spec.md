# telemetry Specification Delta

## MODIFIED Requirements

### Requirement: The run ledger is append-only and records one run window per main run

ptp SHALL maintain an append-only NDJSON run ledger at `<telemetry.root>/<epic>/runs.ndjson`, one JSON
object per line, whose record SHALL carry exactly these fields: `run_id`, `epic`, `change_id`,
`command`, `phase`, `agent_role`, `agent_label`, `cli`, `session_id`, `t_start`, `t_end`, `outcome`.

`phase` SHALL be one of `brainstorm`, `plan`, `apply`, `review`, `archive`, `deploy`, `other`.
`agent_role` SHALL be one of `main`, `subagent`, `workflow-agent`, `codex`. `cli` SHALL be one of
`claude`, `codex`. `t_start` and `t_end` SHALL be ISO-8601 UTC timestamps with milliseconds.

The `outcome` values a writer SHALL ever write are `completed`, `refused`, and `needs-human-action` on
a close line, and the empty string on an open line. `unclosed` SHALL be a **reader-derived** value only
— a reader assigns it to an open line that has no matching close line — and SHALL never be written to
the ledger by any write point.

Every non-timestamp field SHALL be derived, never guessed, and every derivation SHALL be defined in the
`ptp-telemetry` skill:

- `run_id` SHALL be minted **exactly once per run**, at that run's earliest known boundary, and SHALL
  then be **propagated** to any other writer of that run rather than re-derived by it. The minter is
  normally the side that writes the open line; the single exception is the `ptp-full-apply` fan-out,
  where the workflow measures the window but writes no file, so it mints the id when it captures
  `t_start` and hands it to both actual writers. Re-derivation is
  explicitly insufficient: two writers bracket the same run at slightly different instants, so their
  independently captured `t_start` values differ and independent derivation would yield two ids for one
  run. The minting scheme is free — a random nonce is as acceptable as a derived value, because
  propagation, not reproducibility, is what makes reconciliation work — but the **default** SHALL be the
  join `<agent_label>|<t_start>|<session_id>`, which is human-legible when grepping the ledger. Whatever
  scheme is used, the id SHALL be a single line-safe token containing no CR, LF, comma, or double quote,
  and a minter SHALL append a short random suffix whenever it cannot rule out that another run in the
  same session shares its `agent_label` and millisecond `t_start`.
- `session_id` SHALL be the ambient Claude Code session id of the **writing** session. Because every
  write point in this change is written by a Claude session — including the Codex windows, which are
  bracketed by the shelling-out Claude session — a Codex row SHALL carry that bracketing session's
  `session_id` rather than an empty one. Only a writer that genuinely has no session id writes the
  empty string, and an unavailable `session_id` SHALL never block a write.
- `phase` SHALL be derived from the observed ptp command by a documented command→phase mapping, with
  `other` as the fallback for any command the mapping does not cover.
- `agent_label` SHALL identify the observed unit of work in `<work>:<id>` form (for example
  `apply:0032_01`), matching the `label` the workflow already passes to `agent()` where one exists. The
  outer-session command bracket's `<work>` SHALL be `command-<name>` (for example
  `command-plan:0057_01`), so a command row and the subagent row of the same command never share a
  `change_id`+`command`+`phase`+`agent_label` grouping key and the report's review-loop iteration
  derivation cannot fuse the two into one over-long group.
- `epic` and `change_id` SHALL come from the change id resolved by `skills/ptp-change-selector/SKILL.md`
  §1, with `change_id` empty for an epic-level or unresolved invocation.
- `agent_role` and `cli` SHALL come from a table in the `ptp-telemetry` skill keyed by the write point,
  so that no individual write point invents its own values: the `ptp-run-at-model` foreground spawn is
  `subagent`/`claude`; its `main=codex` shell-out is `main`/`codex` (the main implementer, not a
  reviewer); a read-only `codex exec` reviewer call site is `codex`/`codex`; a `ptp-full-apply` measured
  `agent()` is `workflow-agent`/`claude`. The `main`/`claude` pairing SHALL be emitted by exactly one
  write point — the outer-session command bracket defined by *An outer-session command bracket
  attributes whole-command work* below — and by no other.
- `outcome` SHALL come from the observed unit's own terminal state, mapped by a table in the
  `ptp-telemetry` skill: `ptp-run-at-model` maps its three relayed states straight through, and the
  `ptp-full-apply` launcher maps its agents' enums per the workflow requirement below. An open line
  SHALL always carry the empty string, and no close line SHALL ever be written with an empty `outcome`.

Each run SHALL be recorded as **two** appended lines sharing one `run_id`: an *open* line written before
the observed work begins, with `t_end` and `outcome` empty; and a *close* line written after it ends,
with both populated. Every write SHALL be a single append of one complete line. No writer SHALL ever
read the ledger before writing to it, and no writer SHALL modify or rewrite an existing line — so
concurrent writers cannot produce a lost update or a partially overwritten record. Each record SHALL be
a single bounded line of controlled values, and no field SHALL contain a CR or LF character (a writer
strips them), so a record is always exactly one physical line. No writer SHALL take a lock: the
guarantee is that no existing line is ever lost or rewritten, **not** that a torn final line is
impossible — a partially flushed trailing line is tolerated and skipped by the reader.

**Post-hoc runs.** A writer that can only observe a run *after* it has ended — the `ptp-full-apply`
launcher, which receives the workflow's measured windows only once the workflow returns — SHALL still
write both lines, carrying the measured `t_start` and `t_end`, but appended together after the fact.
Such a run trades crash visibility (a workflow killed mid-run leaves no rows at all) for the sandbox
constraint that makes it unavoidable, and the post-hoc form SHALL NOT be used by any other write point.

The same fan-out path carries the other permitted departure from "open before the observed work
begins": the optional crash-visibility open line a spawned `ptp-full-apply` agent may append under the
injected `run_id` is necessarily written **after** that agent's own work has started, because the agent
must be running before it can write anything. It is a best-effort *late* open, it is likewise confined
to the fan-out path, and it SHALL NOT be used by any other write point.

A reader SHALL pair lines by `run_id`, SHALL report an open line with no matching close line as
`outcome=unclosed`, and SHALL skip an unparseable line rather than aborting.

Because two writers may record the same run, a reader SHALL reduce every line sharing one `run_id` to
exactly **one** run, using fixed precedence defined over field *values* rather than encounter order, so
the result does not depend on the order lines appear in the file: the **smallest valid `t_start`** wins;
among close lines the one with the **smallest valid `t_end`** contributes both its `t_end` and its
`outcome` (ties broken by the lexicographically smallest serialized line, so "earliest" never degrades
into "whichever was read first"); a run with any close line is closed; and the run counts as one —
never two — in every count `status` reports.

The record shape SHALL be defined in exactly one file — the `ptp-telemetry` skill. Every other write
point SHALL reference it rather than restating the field list.

#### Scenario: A crashed run is still visible

- **WHEN** a run's open line is written and the session is killed before the close line is written
- **THEN** the run remains present in the ledger and is reported with `outcome=unclosed`, rather than
  leaving no trace of the run at all

#### Scenario: Concurrent writers do not corrupt the ledger

- **WHEN** two agents append ledger lines at the same moment
- **THEN** neither line is lost and neither overwrites the other, because each write is a single append
  of one bounded line and neither writer reads or rewrites existing content; a torn trailing line, if
  one ever occurs, is skipped by the reader rather than aborting it

#### Scenario: The record shape is defined once

- **WHEN** the ledger's field list is searched for across `skills/`, `commands/`, and `workflows/`
- **THEN** it is enumerated only in `skills/ptp-telemetry/SKILL.md`, and every other site refers to
  that skill instead of repeating the fields

#### Scenario: A command row and its subagent row stay separate groups

- **WHEN** `/ptp:plan 0057_01` writes both an outer-session command row and the `ptp-run-at-model`
  subagent row for the same change, command, and phase
- **THEN** their `agent_label` values differ (`command-plan:0057_01` versus `plan:0057_01`), so the
  report's review-loop grouping — keyed on change id, `command`, `phase`, and `agent_label` — treats
  them as two groups rather than numbering them as two iterations of one loop

## ADDED Requirements

### Requirement: An outer-session command bracket attributes whole-command work

ptp SHALL bracket the **outer session** of every ptp command that routes its main work through
`ptp-run-at-model` with one ledger run — the *command bracket* — so that model rows whose trace group
falls wholly within the bracket's window but outside every spawned run's window are still tagged with
the invoking command, its pipeline phase, and the resolved change id. The bracket SHALL be the one write point emitting the
`main`/`claude` role/CLI pairing.

The bracket's record SHALL be an ordinary ledger run: same fields, same two-line open/close form, same
`run_id` minting-and-propagation rule, same derivations for `command`, `phase`, `epic`, `change_id`, and
`session_id`. Only two values are fixed here: `agent_role` SHALL be `main` with `cli` `claude`, and
`agent_label` SHALL be `command-<name>:<change_id>` — the `<work>:<id>` form with `command-` prefixed to
the command name, and `<change_id>` empty for an epic-level or unresolved invocation.

The bracket SHALL be defined in exactly one file, `skills/ptp-telemetry/SKILL.md`, and every write site
SHALL reference that definition rather than restating the field list.

**Placement.** The open line SHALL be appended in the slot `ptp-run-at-model` already occupies for
telemetry — after the telemetry auto-start preamble and **before** the ledger open of the spawned main
run — and SHALL reuse the preamble's single resolution of `telemetry.mode` rather than resolving it
again, so the telemetry-off path still performs exactly one layered configuration read. The close line
SHALL be appended when that skill relays the main run's terminal result, with `outcome` mapped straight
through from the relayed state.

**Containment, not new attribution logic.** Because the bracket opens before and closes after every run
spawned within it, its window strictly encloses theirs, and the existing span-attribution rule — which
selects the candidate run whose window contains every span of the trace group and, among those, the one
with the latest `t_start` — SHALL resolve an inner span to the inner run and an outer-session span to
the bracket. Each span SHALL therefore continue to resolve to exactly one run, so a total summed over
runs remains a partition of the rows and no span is counted twice. No attribution rule is changed by
this requirement — including in the millisecond-tie case, where a bracket and an inner run recorded at
the same `t_start` fall to the existing smallest-`run_id` tie-break: the span still resolves to exactly
one run, and because a bracket and the runs it encloses carry the same `command`, `phase`, `epic`, and
`change_id`, a tie resolved to the bracket coarsens only the role/label breakdown and changes no
per-command, per-phase, or per-change total.

**Nesting.** When one ptp command invokes another inline in the same session, more than one bracket MAY
be open at once. Every bracket SHALL still be written, the innermost SHALL win containment by the rule
above, and no writer SHALL read the ledger to decide whether to open a bracket — which would break the
invariant that no writer reads the ledger before writing to it.

**Scope limits, stated rather than hidden.** Three are known and none SHALL be presented as covered.
First, a ptp command that does not route its main work through `ptp-run-at-model` SHALL NOT open a
bracket, and its outer-session spans SHALL remain unattributed. Second, a bracket SHALL NOT be claimed
to attribute rows produced **before its own open line** — the routing turn and the command/skill
description inventory the CLI loads before any skill body runs precede every ptp-authored line, so no
write point can enclose them. Third, and symmetrically, a bracket SHALL NOT be claimed to attribute rows
produced **after its own close line** — the close is appended at the relay, before the outer session
reports, and no ptp-authored line runs after the session's last output, so the final reporting turn lies
outside every run window. Fourth, because the existing attribution rule selects a run only when its
window contains **every** span of a trace group, a trace group that straddles either of the bracket's
two lines SHALL resolve to no run and SHALL remain unattributed — the bracket SHALL NOT be widened, and
no group SHALL be split, to absorb it. The bracket's claim is therefore over the trace groups contained
**between** its two lines, not over the whole wall-clock session, and rows outside that window SHALL
remain unattributed rather than being assigned to the bracket after the fact. `skills/ptp-telemetry/SKILL.md` SHALL state all four
limitations explicitly.

The bracket is a telemetry data write and SHALL therefore obey the fire-and-forget ordering unchanged:
gated on `telemetry.mode`, every error swallowed, never delaying past its own write, never altering the
command's terminal state, output, or ordering.

#### Scenario: Outer-session work is attributed to its command

- **WHEN** telemetry is on and a ptp command that routes main work through `ptp-run-at-model` produces
  model rows in its outer session whose whole trace group lies after its bracket's open line and before
  its main run is spawned
- **THEN** those rows carry that command, its phase, and the resolved change id, rather than being
  written to `_unattributed/`

#### Scenario: An inner run keeps its finer attribution

- **WHEN** a span falls inside both a command bracket's window and the window of the main run spawned
  within it
- **THEN** it is attributed to the spawned run — the innermost fully-enclosing window — and carries that
  run's own role/CLI pair from the write-point table rather than the bracket's, and it is not also
  counted against the bracket

#### Scenario: An interrupted command leaves an unclosed bracket, not a corrupt one

- **WHEN** a command is killed after its bracket's open line is appended and before its close line is
- **THEN** the bracket is reported by the reader with `outcome=unclosed`, exactly as any other run whose
  close line is missing, and nothing else about the store changes

#### Scenario: Rows outside the bracket's two lines are left unattributed, not backdated

- **WHEN** model rows are produced in a command's outer session **before** its bracket's open line is
  appended — the routing turn and the description inventory — or **after** its close line, as the final
  reporting turn is, or in a trace group that straddles either line
- **THEN** they remain in `_unattributed/` and no writer widens the bracket's `t_start` backwards or its
  `t_end` forwards to absorb them, and both limitations are stated in
  `skills/ptp-telemetry/SKILL.md`

#### Scenario: A non-funnel command is honestly left out

- **WHEN** a ptp command that does not route main work through `ptp-run-at-model` runs with telemetry on
- **THEN** no command bracket is written, its outer-session spans remain in `_unattributed/`, and the
  limitation is stated in `skills/ptp-telemetry/SKILL.md` rather than being presented as covered

#### Scenario: A failed bracket write changes nothing

- **WHEN** the store is unwritable at the moment a bracket's open or close line would be appended
- **THEN** the write is abandoned silently and the command completes with the same terminal state,
  ordering, and output it would have produced with telemetry off
