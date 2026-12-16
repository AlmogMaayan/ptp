sonnet.medium

Prose-contract change only: three edit sites (one inserted paragraph in `skills/ptp-review-loop/SKILL.md`
step (c1), one replaced sub-bullet and one replaced bullet in `agents/ptp-review.md`) plus a spec delta
that is already written and already validates. No code, no state, no concurrency, no security or
data-integrity surface, no migration, and no test suite to satisfy — verification is `openspec validate`
plus a handful of greps, all of which `tasks.md` spells out with expected outputs.

MODEL — sonnet. The hardest task is an exact-text replacement whose replacement text is given verbatim
in `tasks.md`. None of the opus triggers apply: the blast radius is one shared filter step, but the
change is purely additive on prose and purely subtractive on the drop set, it touches a single spec
capability (`review-loop`), and no design judgment is left open — every decision (conjunctive
predicate, reference-vs-restate, ADDED-vs-MODIFIED, Phase 2 by reference) was settled during planning
and is recorded in `design.md`.

EFFORT — medium. The anchor row is `sonnet · medium` (a typical, well-scoped change). The round-down
trigger was considered and deliberately **not** taken: task 4.1 still asks the implementer to compare
four restatements and reconcile any divergence against the delta, which is a small but real judgment,
and tasks 2 and 3 are indentation-sensitive in-place replacements inside long, near-duplicate bullets
in a file where an off-by-one match silently corrupts a neighbouring rule. That residual local
reasoning is what `medium` is for; `low` would risk a fuzzy match landing in the wrong bullet.
