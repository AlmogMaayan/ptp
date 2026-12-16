sonnet.high

The implementation is additive prose across four Markdown contract files — four registry entries plus
seven other enumeration sites in `skills/ptp-config/SKILL.md`, three touch points in
`commands/config.md`, one new resolver section in `skills/ptp-backlog/SKILL.md`, and a README
subsection — with no code, no data migration, no concurrency, no security surface, and one spec delta
file. Every edit has a directly adjacent template in the same file: `parallel.*` is the
new-parent/registry/menu/error-table template, `codex.model` and `review.maxIterations` are the
string- and integer-validation templates, and the `review.*` resolvers in `ptp-review-loop` are the
layered-forgiving-reader template. Design judgment was spent at plan time (owner+number versus a URL,
three enum values versus two keys, no-silent-downgrade, spec-capability placement) and is settled in
`design.md`; nothing is left open for the implementer to decide.

Model is `sonnet` rather than `opus` because no signal in the rubric's opus column is present — no
concurrency, no locking, no auth, no schema migration, no novel architecture, no cross-service
coordination — and the whole change is an extension of a pattern this repository has executed twice
before (`0034_01`, `0040_01`). It is not `haiku` for two reasons. First, the change must be **provably
inert**: its point is that no backlog behavior moves, so the implementer must resist adjusting
`ptp-backlog`'s *Location* sentence, which sits a few lines above the new section and will read as
incomplete once three alternative systems are documented beside it — and the required outcome is a
`git diff` that is one contiguous insertion. Second, the `backlog` parent must gain **exactly one**
shape-validation rule and **exactly one** parent-creation clause covering four keys, where the naive
edit is four copies; the config spec makes either mistake a spec violation rather than a cosmetic miss.

Effort is `high` rather than `medium` — one notch above the otherwise-analogous `0040_01`, which was
`sonnet.medium` — because this slice adds **four** keys instead of one, and the enumeration surface
scales with the key count: sixteen distinct touch points across `skills/ptp-config/SKILL.md` and
`commands/config.md`, each individually trivial and collectively easy to under-complete, plus a new
parent that did not previously exist and so has no in-place clause to extend. The resolver is also
materially larger than `review.minSeverity`'s: four independent per-key validity rules, an explicit
per-key independence property (one invalid key must not discard a layer's other valid keys), and a
cross-key completeness rule with two normative prohibitions. It does not reach `xhigh` because no task
involves interacting constraints or non-obvious wiring — the task order is a convenience, not a
correctness requirement, and every task is verifiable in isolation by grep or diff.
