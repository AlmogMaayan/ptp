# Design

## Decisions

**N epics are N operations, never one operation with N commits.** `ptp-backlog-write` bounds the
*shape of an operation*, not the number of operations per invocation: one invocation may run any number
of sequential operations, but the backstop refuses — before its first dispatch — an operation that
would write `status` on more than one entry
(`skills/ptp-backlog-write/SKILL.md:90-100,143-151`). So each created epic is its own operation, with
its own pre-dispatch snapshot, journal, and single `status: backlog` commit. The command therefore adds
**no** transport or write surface: the existing sequence already carries this pattern, and
`/ptp:backlog-add`'s per-operation persistence is reused verbatim.

**Segmentation is autonomous, with no delimiter grammar.** The `opus.high` main run reads the free-text
request and splits it into self-contained deliverable-epic descriptions as a judgment step. No
delimiter (blank line, numbered list) is imposed: the request is prose, the command is autonomous, and
a grammar would refuse ordinary text. A request that yields one description runs as one operation,
degenerating cleanly to `/ptp:backlog-add`.

## Failure

**Fail-stop across operations.** The operations are independent — no create depends on an earlier one —
so nothing forces an order for correctness. The command still settles them sequentially and halts on
the first operation that does not settle, because a store defect or an unreachable board fails every
subsequent operation identically; continuing would dispatch N near-certain failures instead of one. On
a halt the command reports the failing operation's verdict, names the entries already created (node id,
title, `status: backlog`), and marks the remaining descriptions not-attempted. No compensating write is
issued, so an earlier settled create is never rolled back — the backlog ships no delete operation and a
"rollback" could delete work that in fact succeeded
(`skills/ptp-backlog-write/SKILL.md:453-463`). The command therefore never claims a mid-run failure
left the store unchanged; that guarantee is retained for refusals only, exactly as `/ptp:backlog-add`
states it (`openspec/specs/backlog/spec.md:125-129`).
