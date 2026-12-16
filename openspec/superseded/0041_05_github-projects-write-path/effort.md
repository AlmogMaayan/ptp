opus.xhigh

**Amended after the `dependencyTracking: false` / `atomic: false` decisions, and the verdict is unchanged.**
Dropping dependency tracking removes breadth — three write fields, detection's invocation, the reverse-edge
write path, R1's detection-driven **whole-item** read and the circularity argument for it (R1 still enumerates
the board for id allocation and for the creation-payload match set), and two inherited same-write clauses —
but removes **none** of the traps
below: the status-commit invariant is still a derivation from the single-status-write backstop, the pre-write
check's scope is still the trap in both directions (now over three fields rather than six), the six-outcome /
six-verdict exhaustiveness argument is untouched, and the ambiguous-create recovery with its
match-set novelty test is exactly as delicate. Two *new* xhigh-shaped requirements arrive with the
amendment: the write path must now declare itself against `0041_02`'s capability flags and be recognizable as
**the** substitute contract that declaration obliges — a mis-declaration reads correct and silently reopens a
contradiction with an unconditional never-partially obligation — and the removals must be recorded as **moot**
rather than merely deleted, since a stale "restore the payload fields and edges" or "detection then selects
its targets" sentence is precisely the confident, wrong contract this rubric row is about. Net task count is
slightly up (seven added, none removed — placing the `atomic: false` declaration where the store contract's
omitted-means-`true` rule reads it, gating the mapping's board-owned timestamps, and authoring the
request-level refusal an edge edit meets, which `0041_02` delegates rather than states).

60 tasks across nine groups, and the signals that pick the model are the expensive ones: concurrency
and lost-update handling against a store with no transaction, a cross-service write path over the
GitHub API, and a novel pattern rather than an extension — this slice *replaces* the load-bearing
invariant (`ptp-backlog`'s "every accepted edge, every evidence line, and the primary write land in
ONE write") for one backend while leaving it verbatim for the other. Every failure mode here is silent
rather than loud, which is exactly the profile the rubric's `xhigh` row describes. Getting the write
order backwards produces states the contract already names as its worst outcomes and that nothing in
the file would ever flag: a `cancelled` entry holding a permanent phantom `runBaseline` no later writer
could clear, a `done` entry whose lingering baseline a later run silently destroys, an `in-progress`
entry with a null baseline that cannot be reconciled because there is nothing to diff. The
status-commit invariant's second consequence is a *derivation* from there being at most one status
write per operation, so an implementer who writes it as an assertion and omits the backstop refusal
produces text that reads correct and is false. The pre-write-check scope is the same shape of trap:
extending it to all fields looks safer and is pure cost, while narrowing it off the **three** merge-written
collections this backend actually stores — `changeEpics`, `attributionWarnings`, `runBaseline`; six is the
tracking-backend figure and is not this backend's — silently reintroduces the lost update the whole-file
protocol existed to prevent. On top of
that the slice must hold five concurrently-planned sibling contracts in view — consuming `0041_04`'s
mapping, `0041_03`'s transport, and `0041_02`'s interface **and its two capability flags** without restating
any of them, and providing
primitives `0041_06` has not been written against yet — while touching guards 1–4 and the transition
table by reference only. Opus for the volume of interacting invariants and
the cross-slice reasoning; `xhigh` because the extra deliberation is what catches the clauses whose
omission yields a confident, wrong contract instead of an error.
