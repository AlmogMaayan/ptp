## MODIFIED Requirements

### Requirement: `/ptp:backlog-draft-to-ready` promotes every backlog entry to ready

`/ptp:backlog-draft-to-ready` SHALL read the board, enumerate every entry whose `status` is
`backlog`, and perform one `backlog` → `ready` transition per such entry, touching no entry in any
other status.  The selection predicate SHALL be a single equality on `status`.  "Draft" in the
command name SHALL denote the `backlog` status, there being no `draft` value in the enum.

The command SHALL be a **second performer** of the transition table's `backlog` → `ready` row,
alongside `/ptp:backlog-edit`.  That row SHALL remain **unconditional and guard-free** for both
performers.  Adding this performer SHALL NOT alter, remove, or add any other row, and
`/ptp:backlog-edit` SHALL continue to perform the row unchanged.  Every artifact enumerating the
commands that perform rows SHALL count this command.

Each promotion SHALL be persisted as **its own operation** of the ordered write sequence — the item
already existing, no payload row changing, `status: ready` written as the single commit — with the
pre-dispatch snapshot, the `status` pre-write field check, and the write journal applying.  N entries
SHALL be settled as N sequential operations; the command SHALL NOT assemble one operation carrying
more than one `status` write, that shape being refused before its first dispatch.  No guard of the
command's own SHALL be added: an entry a concurrent edit has moved out of `backlog` SHALL fail the
`status` pre-write field check and halt its own operation.

In the outer session the command SHALL, in order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; run the `ptp-branch-guard` preamble; then start exactly one
`ptp-run-at-model` main run at the resolved target, defaulting to `sonnet.medium`, whose main run's own
branch-guard check is a no-op that must not launch `ptp-branch-prep`.  The command SHALL take **no
positional argument** and SHALL NOT STOP for a missing one.  The main run SHALL start no further main
run, and inside it the command SHALL read and validate through the store's writer-eligibility rule,
refusing past any fatal problem, proceeding over every structural defect, and naming every
outstanding structural problem in its report.

The command SHALL be **autonomous** — asking nothing and pausing for no approval — SHALL NOT chain
`/ptp:backlog-run`, `/ptp:plan`, `/ptp:full`, or any implementation step, and SHALL NOT commit or
archive.  A board with **no** `backlog` entry SHALL be a reported **no-op**, not a defect.

The command SHALL run the per-entry operations in enumeration order and, on the **first** operation
whose verdict is not a success, SHALL **halt** with no compensating write.  Entries already promoted
SHALL remain `ready`.  The report SHALL name each entry's outcome and the halting entry with its
reason, SHALL NOT describe a mid-run failure as leaving the store unchanged, and SHALL scope its
refusal-writes-nothing guarantee to the backlog store, the outer-session branch guard having possibly
already cut a feature branch.

The command SHALL be owned by the `ptp-backlog` skill via an `Owns command:` line there.  The plugin
manifests SHALL remain command-free: the command SHALL be discovered from
`commands/backlog-draft-to-ready.md` by auto-discovery and SHALL NOT be added to any manifest command
list.

#### Scenario: Every backlog entry is promoted, one operation each

- **WHEN** the command runs against a board holding three `backlog` entries and entries in other
  statuses
- **THEN** each `backlog` entry is promoted to `ready` through its own operation whose single commit
  is `status: ready`, no other-status entry is touched, and no operation carries more than one
  `status` write

#### Scenario: The transition stays unconditional for the bulk performer

- **WHEN** the command promotes a `backlog` entry
- **THEN** the transition is performed with no acknowledgement, disposition, or gate, exactly as
  `/ptp:backlog-edit` performs the same row

#### Scenario: A board with no backlog entry is a no-op

- **WHEN** the command runs against a valid board holding no `backlog` entry
- **THEN** it reports a no-op and raises no problem

#### Scenario: A concurrent move out of backlog halts that one operation

- **WHEN** an entry the enumeration selected has been moved out of `backlog` before its commit
- **THEN** its `status` pre-write field check differs and its operation halts, needing no guard of the
  command's own

#### Scenario: A partial run leaves earlier promotions intact and is re-runnable

- **WHEN** one entry's operation fails after earlier entries were promoted
- **THEN** the run halts with no compensating write, the promoted entries remain `ready`, the report
  names each outcome and the halting entry, and a re-invocation re-enumerates the still-`backlog`
  entries

#### Scenario: The manifests gain no command entry

- **WHEN** `commands/backlog-draft-to-ready.md` is added
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` gain no command list
  entry for it

#### Scenario: The main run defaults to sonnet.medium

- **WHEN** the command is invoked with no `model:` token, and separately with `model:opus.high`
- **THEN** the first main run executes at `sonnet.medium` and the second at `opus.high`
