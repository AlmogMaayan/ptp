opus.high

**Model — opus.** The change is cross-cutting and carries real blast radius: nine files across `skills/`,
`commands/`, and `README.md`, and spec deltas against **four** capabilities (`backlog`,
`backlog-github-projects`, `backlog-run`, `backlog-continue`), including two `REMOVED` requirements and a
full-text `MODIFIED` rewrite of the write-sequence requirement. It is also the change that **takes
capability away from four user-facing commands**, so every refusal has to be worded so a user understands
what is gone and why. The subtlety is concentrated in prose that is dense, self-referential, and full of
"stated here and nowhere else" claims: the implementer has to add the affordance table and precheck to
`ptp-backlog-write` without restating an inherited contract, without contradicting an adjacent absolute
(the no-fallback rule, the no-compensating-writes grounds, the never-resolved-by-picking-one doctrine), and
without breaking the delegation split that four commands and two sibling skills depend on. Sonnet would
plausibly produce text that is locally correct and globally inconsistent with those absolutes.

**Effort — high.** Tasks 1–4 are not mechanical edits. Task 1.1 must **re-derive** the no-whole-document-
write conclusion from the resolved transport and retire the `gh`-CLI facts as its justification without
weakening the conclusion. Task 2 must place the precheck at carrier granularity rather than field
granularity — the single choice that decides whether `/ptp:backlog-continue` survives — and must record the
race case as a **derivation from the existing pre-write-check difference rule** rather than as a new rule.
Task 3 must mark W1, `unresolved-create`, `unidentified`, the board scan, and the orphan repair as
**unreachable rather than deleted**, and separately mark two rules as **vacuous rather than unreachable**,
keeping the journal's six-and-six enumeration intact — a distinction that is easy to collapse and, once
collapsed, hard to notice. Tasks 5–8 each have an ordering constraint that is the point of the task (before
the branch guard; between classification and the legality gate; before any `/ptp:full`; at target selection
*and* at the snapshot), and getting one wrong reintroduces exactly the late-failure hazard the change
exists to remove.

**Not xhigh.** The change writes nothing to any store, adds no concurrency, and preserves every invariant
by **refusing** — the safe direction — and the hard design work is already settled in `design.md` and
`proposal.md`. **The round-down trigger does not fire:** the residual risk here is executional (holding
dense, mutually-referential prose consistent across nine files), which the rubric excludes from the
trigger, and Tasks 1.1, 3.4, and 5.4 still leave the implementer real judgment about where the markings
live and how they are worded.
