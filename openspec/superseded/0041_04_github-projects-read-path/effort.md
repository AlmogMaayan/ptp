opus.high

The work is entirely prose — new sections in one skill, **two registry rows and nothing else** in another
(the named cross-reference an earlier draft planned is dropped), edits to **one** command file (`commands/backlog.md`; the four writer commands are read and
verified, not modified), a README sentence and skills-table row, and one new capability spec plus one
narrowly modified requirement — and nothing executes, so there is no test
suite to converge against and no runtime behavior to regress. What lifts it above transcription is that
tasks 2–5 write **the contract two later slices inherit**: `0041_05`'s writer and `0041_06`'s runner both
read the field mapping, the block's canonical serialization, the allocation precondition, and the handle
table straight out of this file. A carrier defined a shade too loosely here becomes a writer that
round-trips a card lossily, and that loss is silent and unrecoverable — the board is not necessarily
tracked by anything.

Four places need judgment during implementation rather than copying. The **membership rule** (task 2.1)
has to place "an item with no `Backlog ID`" outside the entry set *before* the required-field check runs;
get the ordering backwards and every hand-dragged card becomes a `malformed-entry` on `id`, which under
writer eligibility locks every writer out of the board — a lockout produced by the single most likely
real-world event. The **required-vs-optional carrier split** (task 2.3) is what decides whether a missing
field is fatal or invisible, and it has to stay consistent with the never-coerce rule three sections
later. The **v1-default version divergence** (task 3.1) knowingly contradicts `ptp-backlog`'s file gate,
so its justification must be written well enough that a later maintainer does not "fix" it into a backend
that cannot read any pre-existing board. And the **honest-failure rule** (task 4.3) is the one place where
a plausible-looking implementation is actively dangerous: an unreadable board rendering as "no entries
yet" is a view a user acts on, so the fatal classification has to hold across the transport, the
preflight, and the pagination path alike.

A fifth place needs judgment, added with the decision to drop dependency tracking (`design.md` §1.7): the
**`dependencyTracking: false` declaration and the ready-set restatement** (tasks 2.6, 4.1, 7.3). The trap is
wording it as a *change* to the core `ready-set` operation — it is not; the operation, its ascending-id order,
and its suppression rule are inherited verbatim, while **which** of `0041_02`'s two ready-set definitions applies is selected by the declaration — the dependency predicate is not evaluated at all rather than evaluated-and-inert,
there being no edges to filter on. Get that wrong and a later slice "restores" a dependency filter, or a
reviewer reads the empty absence of `unknown-id`/`cycle` findings as a graph that was checked and found clean.
The same care applies to the three unmapped field slots: they are **not materialized at all** by declaration —
not defaulted by the tolerant read either, which is `0041_02`'s own rule for a non-tracking backend — and
writing them as "optional carriers that happen to be missing" invites someone to map them back. The
`dependencyTracking: false` declaration itself goes in the **backend's own skill**, not in a registry-row cell:
that is where `0041_02` puts a backend's capabilities, and an earlier draft of this slice had it on the rows.

Opus for that inherited-contract blast radius and for the two rules that are correct only when worded
precisely — the never-coerce boundary and the unavailable-vs-empty distinction on an unparseable block, where
the wrong default silently asserts that an entry holds no undispositioned attribution warning and links to no
change epic.
`high` rather than `xhigh` because `brainstorm.md` and `design.md` have already settled every substantive
decision (eleven decisions, each with its rejected alternatives, dependency tracking included), there is no
state machine or concurrency to
reason about, the ready set and the nine codes are referenced rather than re-derived — and dropping dependency
tracking removed work rather than adding it, retiring the id-graph masking rules an earlier draft needed — and tasks 6–11 —
the confirm-no-cross-reference check, the command wiring, the README sentence, the greps, and the manual
trace — are
checklist work. Rounded up from `sonnet.high` on the same reasoning `0036_01` used: this file's wording
is inherited verbatim by the slices that follow it.
