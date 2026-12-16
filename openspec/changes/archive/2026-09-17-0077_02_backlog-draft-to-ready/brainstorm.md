## Decision

Add a new command `/ptp:backlog-draft-to-ready`, owned by the `ptp-backlog` skill, that reads the
backlog board, enumerates every entry whose `status` is `backlog`, and runs one `backlog` → `ready`
status transition per such entry.  Each promotion is dispatched as its own operation of the ordered
write sequence, because `skills/ptp-backlog-write/SKILL.md` forbids more than one `status` write per
operation and settles N entries as N sequential operations.  The command adds
`/ptp:backlog-draft-to-ready` as a second performer of the existing `backlog` → `ready` row in
`skills/ptp-backlog/references/status-transitions.md:36`, alongside `/ptp:backlog-edit`, and that row
stays unconditional and guard-free.

## Alternatives

- Bulk-promote inside one write group with N status commits — rejected: the ptp-backlog-write
  backstop refuses an operation writing `status` on more than one entry
  (`skills/ptp-backlog-write/SKILL.md`, "status last / backstop refusal"), so N operations is the
  only legal shape.
- Add a guard/precondition to the bulk `backlog` → `ready` transition — rejected: the row is
  unconditional today (`references/status-transitions.md:47`, no writer produces a `backlog` entry
  with a non-null `runBaseline`), and the per-write `status` field check in ptp-backlog-write already
  protects each commit against a stale snapshot, so a bulk performer needs no new guard.
- Route through `/ptp:backlog-edit` per entry — rejected: backlog-edit takes a single node-id target
  and a free-text instruction (`commands/backlog-edit.md`); a one-shot bulk command is the requested
  affordance and needs its own enumeration step.

## Assumptions

- The user's "draft" status maps to the enum's starting status `backlog`
  (`openspec/specs/backlog/spec.md`: `status` enum is `backlog`/`ready`/`in-progress`/`in-review`/
  `done`/`blocked`/`cancelled`; `/ptp:backlog-add` sets `backlog`).  There is no literal `draft`
  value, and `backlog` means "accepted but not yet ready to run".
- The command promotes only `backlog` entries and touches no entry in any other status; an empty
  set of `backlog` entries is a reported no-op, not a defect.
- Version bump is a minor `0.15.0` (a new command is additive), reconciled with sibling slices at
  apply/review time.
