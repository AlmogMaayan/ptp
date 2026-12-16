opus.high

This slice writes no code — it authors one skill, one command, and README prose — but the prose is
load-bearing in a way that ordinary documentation is not, and three of its passages fail silently if
they are written even slightly wrong.

The first is the unwrapped-execution contract. Every other write-capable ptp command is wrapped in a
`ptp-run-at-model` main run; this one must not be, because `/ptp:full` spawns subagents *and* launches
the `ptp-full-apply` Workflow, so a wrapper would push the first epic's Workflow launch to a second
nesting level and throw. An implementer working from muscle memory adds "run this at `opus.high` via
`ptp-run-at-model`" as a matter of course, and the result is a command that never runs at all. Getting
this right means holding the nesting budget, `ptp-run-at-model`'s nesting caveat, and `/ptp:full`'s
internal spawning shape in mind simultaneously while writing text that reads as a deliberate exception
rather than an oversight — and that also explains why the runner consequently accepts no `model:` or
`fast:` token, a restriction a reviewer will otherwise read as a gap.

The second is the two-write protocol and its crash windows. WRITE 1 exists precisely so that a
non-converged or killed run does not orphan the change folders `/ptp:full` minted, and this slice must
leave entries in the exact field shapes `0036_03`'s reconciliation gate reads — including the awkward
shape where a crash leaves only authoritative `terminal-report` ids and no unconfirmed one, which is
the case that forced that gate to be wider than it looks. Coalescing the two writes, or routing an
absent report's diff prefixes to `attributionWarnings` instead of `changeEpics`, are both one-word
changes that produce a plausible-looking document and a permanently broken recovery story. The
attribution rules carry two asymmetries that read as inconsistencies until the reasoning behind them
is reconstructed, so they must be written with the reasoning attached.

The third is the ready-set recomputation. Computing it once instead of per iteration turns a `rounds:5`
run over a dependency chain into a one-epic run — behavior that looks like a small ordering quirk in
review and defeats the command's entire purpose in practice.

Add the terminal-state classification — six states whose disjointness comes from control flow rather
than from a precedence rule: a halt exits the loop before the cap or the ready set is consulted, and
the two starvation states are exact complements of each other (so there is deliberately **no**
precedence rule between them, and the structural one is provably unreachable on a validated file) —
the
two-vocabulary report mapping that must not collapse `applied (review pending)` up to epic level, and
the deliberate distinction between forbidden epic-level fan-out and unchanged per-epic `parallel.mode`
fan-out — a distinction that, misread, would silently regress `/ptp:full` — and this sits solidly in
opus territory. `high` rather than `xhigh` because the design decisions are all made and recorded here
and in `design.md`: the apply stage is faithful transcription into two files plus five README edits,
with no open architectural choice left to the implementer and no existing file being restructured.
