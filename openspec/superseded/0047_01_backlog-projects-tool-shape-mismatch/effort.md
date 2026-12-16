opus.high

**Model: opus.** `tasks.md` is twelve edits, but ten of them land inside one 859-line normative contract
whose clauses interlock: the required-set section, the preflight algorithm, the presence table, the
anti-truncation rule, the cause tables, the record, and the STOP message each restate or depend on the
others. Nearly every task is *"change this rule while preserving that absolute stated elsewhere in the
same file"* — the invariant-seven label set, the fail-closed direction, literal-namespace containment, the
closed-set discipline, the tier gate. That is judgment about a document, not text substitution, and it is
the class of edit a cheaper model drifts on: it will happily produce fluent prose that quietly repeals an
absolute two sections away. Blast radius supports the same call — the record is a **seam** that three
sibling slices (`0047_02`/`03`/`04`) read, and the change modifies five requirements across the
`github-projects-mcp` capability plus adds one.

**Effort: high.** Interacting constraints and non-obvious wiring, which is squarely `high`. It was weighed
against `xhigh` because the work is invariant-shaped, and one invariant in particular —
`archiveReachable` never reporting `true` without positive schema evidence — has a failure mode the
contract itself describes as *the backlog runner executing the wrong epic, discovered late*. Task 6 walks
straight past a live `query` parameter that a careless reading marks `true`. `xhigh` was not taken because
every one of those invariants is **stated in the same file being edited and checkable by inspection**, and
each carries a grep assertion in `tasks.md` that fails before its edit and passes after; nothing here is
concurrent, timing-dependent, or otherwise uncheckable, which is what `xhigh` is reserved for.

**The round-down trigger does not fire.** `tasks.md` does leave design judgment largely closed — each task
names the file, the concrete edit, and the verification command. But the rubric excludes exactly this case:
the residual risk is **invariant** risk, not design risk. The plan tells the implementer what to write; it
cannot stop them from writing it in a way that breaches a fail-closed absolute, which is why the effort
dial stays where the risk is.
