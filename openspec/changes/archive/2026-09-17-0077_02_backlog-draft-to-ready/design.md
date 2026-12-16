# Design

## Decisions

**One operation per entry, never one operation with N commits.**  `ptp-backlog-write`
(`skills/ptp-backlog-write/SKILL.md`) refuses, before W1, any operation writing `status` on more than
one entry, and settles N entries as N sequential operations.  So the command iterates the enumerated
`backlog` entries and dispatches one operation per entry: item exists, no payload row changes,
`status: ready` as the single commit.  Each operation carries its own snapshot, its own `status`
pre-write field check, and its own journal.  The command assembles no bulk write.

**The transition needs no new guard.**  The `backlog` → `ready` row is unconditional and guard-free
today (`skills/ptp-backlog/references/status-transitions.md`): no writer produces a `backlog` entry
holding a non-null `runBaseline`, so there is nothing to reconcile.  A bulk performer inherits that
unchanged.  Per-entry safety is the ptp-backlog-write `status` pre-write field check, which re-reads
the entry's `status` against the snapshot immediately before the commit.

**Enumeration and empty set.**  Select entries whose `status` is exactly `backlog`, over the read set
in the canonical order `ptp-backlog` defines.  The predicate is a single equality, mirroring the
ready-set predicate.  No `backlog` entry present is a reported no-op, matching how an empty ready set
is a triage state rather than a fault.

## Failure

The command runs the per-entry operations in enumeration order and stops at the first operation whose
verdict is not a success (a `refused` or `uncommitted-partial` from ptp-backlog-write, or a writer
STOP).  Entries already promoted stay `ready`; no compensating write is ever issued, per
ptp-backlog-write.  The report names each entry's outcome and the halting entry with its reason.  The
command is therefore re-runnable: a second invocation re-enumerates the still-`backlog` entries and
resumes.

## Interfaces

The command mirrors `/ptp:backlog-add` and `/ptp:backlog-edit`: it strips an optional
`model:<model>.<effort>` token, runs the `ptp-branch-guard` preamble in the outer session, then starts
exactly one `ptp-run-at-model` main run at the resolved target (default `opus.high`) whose own
branch-guard check is a no-op.  It takes no positional argument — its subject is every `backlog`
entry — so it STOPs on nothing but an invalid `model:` token.  It is owned by `ptp-backlog` (its
`SKILL.md` gains an `Owns command:` line), the same owner as the two sibling backlog commands whose
directories are not `skills/ptp-<name>/`.
