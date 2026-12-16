opus.high

**Opus** on blast radius and contract subtlety. Twelve tasks span an executable workflow script, an
agent prose contract that is itself a gate producer, three command files, two orchestration skills, the
README, a brand-new spec capability, and three MODIFIED requirements in an existing one. The change
adds a **terminal-state enum member** to the value the convergence gate keys on, and gets it wrong in
either of two silent directions: adding `FIX_TARGET_ESCALATION` to a green-state list would let a story
that made *no* fixes pass the gate and let the run continue applying on top of unreviewed code, while
mishandling the "already escalated" case would let the script re-spawn without bound. Both failures are
invisible in a normal `opus.*` run — which is every run in this repo today, because the escalation path
is dormant at the `opus` ceiling by design — so a weaker model's mistake would not surface until the
first `sonnet` story, long after review. The `fast-mode` deltas compound this: the slice **inverts** an
existing normative scenario (an all-`sonnet` story set now fires the non-opus no-op instead of reading
settings), and an implementer who reads that as a regression to be avoided will re-hardcode exactly the
premise the slice exists to remove.

**high**, not `medium`: the round-down trigger does **not** fire, for two independent reasons.

First, the executional-risk carve-out applies. This is gate and control-flow work — a convergence
predicate, a one-shot dispatch bound, and a three-writer telemetry invariant (`timings` must hold one
entry per `agent()` call, in call order, all of it behind the existing `telemetry` boolean). Detail in
`tasks.md` removes the risk of *deciding* wrongly; it does not remove the risk of getting a
correctly-decided edit subtly wrong, and every one of these is the kind that fails silently.

Second, and decisively, real design judgment is **left open by construction**. Task 0 is a gate that
sends the implementer to read `0049_01`'s shipped fix-mode surface, whose exact invocation shape was
unknowable at plan time; tasks 3 and 4 then have to be written against that real surface rather than the
placeholder wording. `design.md` fixes every decision this slice can fix — the seed table, the ladder,
the dispatch table, the degradation posture, the forbidden-moves list — but it cannot fix an interface
that does not exist yet, and the correct response to a mismatch (STOP and report, versus widen the
vocabulary) is precisely the judgment call a lower effort dial would get wrong.

Not `xhigh`: there is no concurrency here — the loop is strictly sequential and this slice is forbidden
from changing that — no security surface, no data migration, no persisted state, and no config key. The
worst realistic failure is a halted run or one wasted review pass, both loud and both recoverable, not
data loss.
