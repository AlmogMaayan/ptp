opus.medium

The implementation surface is small — one paragraph rewritten in
`skills/ptp-review-loop/SKILL.md` — but the change reaches four spec capabilities
(`full-apply-review-target`, `backlog-run`, `review-severity`, `review-loop`) and settles which
capability is normative about the code review-convergence marker, a fact four later slices of this
epic build on. Cross-cutting reach across multiple spec capabilities plus contract subtlety keeps the
MODEL dial at `opus`: getting task 1.2's rewrite subtly wrong (dropping the sibling-invalidation
reason, or weakening "narrowing, not weakening" into something that lets reviewed content escape a
digest) would leave the skill and its capability disagreeing again, which is the exact defect this
slice exists to remove.

The EFFORT dial rounds one step down from `high` to `medium` under the round-down trigger:
`tasks.md` names every file to touch, the concrete edit, and an executable check for each — greps with
recorded counts, scenario-heading set comparisons with expected cardinalities (7+1 and 8+3), a
`git status --porcelain` scope assertion, and a strict `openspec validate` — so the implementer is
transcribing decisions rather than making them. The round-down does not fire on executional risk here:
there is no concurrency, no invariant to preserve at runtime, no security or data-migration surface,
and no `.js` file changes at all. The one genuine judgment call — task 4.3, deciding whether the
cited source facts still hold — has an explicit stop-and-report escape hatch rather than an open
design decision.
