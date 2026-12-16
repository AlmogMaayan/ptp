# Design — 0062_02_review-autorecut-auto-recut-gate

## Decisions

**Two independent caps, not one.** A depth-only cap would let one slice fan out into an unbounded
number of siblings at a fixed depth (each recut producing many children, all depth 1, forever
budget-exceeded at depth 1 would still be blocked by depth 2 — but a single depth-1 recut producing,
say, 40 children is not blocked by depth alone). A count-only cap would let one deeply-recursive
lineage consume the whole budget before any width problem shows. Depth 2 plus
`max(originalCount*3, originalCount+2)` total growth catches both failure shapes with two small,
statable numbers, and the `+2` floor keeps a single-slice fallback epic able to re-cut at least once.

**Scope: plan-review budget halts only, never `/ptp:plan`'s own `NEEDS SPLIT`.** The request explicitly
asks this to be decided, not left ambiguous. `NEEDS SPLIT` from a slice's own `/ptp:plan` is already a
reported success under Phase A step 1's existing handling (recommend `/ptp:plan-multiple <id>`
manually); folding it into this setting would mean `review.autoRecutOnBudgetExceeded` silently changes
two different mechanisms (`/ptp:plan`'s own too-big verdict, and `review-plan-full`'s budget halt) that
happen to share a remedy. Keeping the scope to the plan-review gate alone means the setting name
(`review.*`) matches what it actually governs — the **review** loop's halt — and an auto-triggered
re-cut child's own `NEEDS SPLIT` during its `/ptp:plan` step is deliberately **not** auto-chained: it
counts as hitting that lineage's cap immediately, because a fresh `/ptp:plan` immediately declaring the
just-cut piece still too big is strong evidence the automatic split heuristic is not working for this
lineage, and the safer response is to hand it back to a human rather than keep guessing.

**One trigger literal set, no fuzzy matching.** The trigger is exactly the two terminal-state strings
`ARTIFACT BUDGET EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED` — never `ITERATION CAP REACHED` or
`PHASE 2 ITERATION CAP REACHED`, which are review-quality caps, not size verdicts, and re-cutting a
slice because its *review* ran out of iterations would discard reviewable content instead of splitting
oversized content, which is not what this setting is for.

**The auto-recut loop is expressed as "run join/recheck/gate again", not as a second gate.** Reusing
the same convergence gate as today, applied to an updated slice set, keeps "every slice green" the
one decision rule stated anywhere — the recut step's only job is to produce a new set for that same
rule to evaluate again, never a parallel decision path.
