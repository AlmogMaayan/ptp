opus.xhigh

This is a structural rewrite of ptp's highest-judgment planning command, and three of its tasks are
easy to get subtly wrong in ways nothing would catch. Splitting steps 2-6 across the subagent
boundary (tasks 3 and 4) has to leave the serial path behaviorally identical while relocating where
members execute — a regression there breaks planning for every user, including those who never turn
parallelism on. The member prompt (task 4.4) carries the single sentence that keeps the design inside
the one-level Agent nesting rule; omitting "do NOT invoke ptp-run-at-model" silently re-creates the
second nesting level the whole restructure exists to avoid. And the beat-2 handoff (task 3.2-3.4)
introduces a parsing boundary where a mis-parse would plan the wrong set of slices while still
producing a confident-looking report — the one failure mode invisible in the output, which is why the
refusal rules must be written exactly. Add genuine concurrency semantics (join-then-gate, the loss of
fail-fast, deterministic ordering, partial-failure reporting) and the removal of a paragraph that
currently forbids the very shape being introduced, and this sits at the top of the rubric: opus for
the cross-cutting blast radius and concurrency reasoning, xhigh because extra deliberation
materially lowers the risk of a wrong implementation on a command every other ptp flow delegates to.
