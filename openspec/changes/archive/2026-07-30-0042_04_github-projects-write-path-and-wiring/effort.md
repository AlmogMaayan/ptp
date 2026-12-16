opus.xhigh

91 tasks across eleven groups, four spec deltas, and every rubric signal that forces Opus fires at
once: **concurrency and lost-update handling** against a store with no transaction and no lock, a
**cross-service write path** over the GitHub API, and a **novel pattern rather than an extension** —
this slice *replaces* the load-bearing invariant every backlog writer was built on ("every mutation of
one invocation lands in ONE write") with an ordered sequence, a commit invariant, a journal, and six
terminal verdicts. `xhigh` because every failure mode here is **silent rather than loud**: getting the
write order backwards produces exactly the states the inherited contract already names as its worst
outcomes and that nothing in the store would ever flag — a `cancelled` entry holding a permanent
phantom `runBaseline` no later writer could clear, a settled entry whose lingering baseline the next
take silently destroys, an `in-progress` entry with a null baseline that cannot be reconciled because
there is nothing to diff.

Four traps in particular reward the extra deliberation, and each yields text that **reads correct and
is false** if it is missed. (1) The status-commit invariant's second consequence — that a
committed-partial state is unreachable — is a **derivation** from there being at most one status write
per operation, so an implementer who writes it as an assertion and omits the backstop refusal ships a
guarantee that is not one. (2) The pre-write check's scope is a trap in both directions: extending it
to every field looks safer and is pure cost, while narrowing it off `runBaseline` looks harmless —
nothing appends to that field — and silently reintroduces a stale read that inverts a **disposition**.
(3) The **`runBaseline`-clear decision** is this slice's first-class deliverable and the whole point of
the xhigh dial: both dispatch orders leave a residual, the wrong one is unrecoverable in a way no
report can repair, and the ground that decides it is a **derivation from the schema's canonical field
order** rather than a preference — a reviewer who reads it as taste will accept the reverse order.
(4) The six-outcome / six-verdict exhaustiveness argument, the ambiguous-create scan's match-set
novelty test, and the orphan repair's three-way split by the identity row's outcome are each one
missing clause away from a report that asserts an outcome the writer does not have.

On top of that the slice must hold three concurrently-planned sibling contracts in view — consuming
0042_03's mapping and read path, gating on 0042_02's preflight, and reasoning over 0042_01's
post-removal schema — without restating any of them, while MODIFYing seventeen published requirements
whose unchanged clauses must survive verbatim and whose predecessors two siblings also touch. Eight of
the eleven task groups end in a mandatory desk-simulation because this repository ships prose contracts
and has no test runner, so deliberation *is* the verification mechanism.
