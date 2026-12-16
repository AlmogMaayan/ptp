opus.high

Seventeen prompt files and two spec capabilities, but the model dial is set by one invariant rather than by
volume: **Agent nesting is one level, and nine of the fifteen call sites in scope already occupy it.** The
single most obvious implementation of this slice — "the fix pass runs at its own target, so step (g) invokes
`ptp-run-at-model`" — throws at runtime for `/ptp:review-loop`, `/ptp:review-full`, `/ptp:review-plan-loop`,
`/ptp:review-plan-full`, `/ptp:review-brainstorm-full`, `/ptp:review-prd-full`, `/ptp:codex-review-loop`,
`/ptp:codex-review-plan-loop`, and `/ptp:codex-review-prd-loop`, and it throws only after
a review has already confirmed findings. A weaker model reading *"dispatch every fix pass at the newly
evaluated target"* off the slice title will write exactly that. Getting it right requires holding the
nesting budget, the wrapped-whole-in-one-subagent requirement, and the two-mode dispatch rule in mind
simultaneously while editing a 490-line shared prose contract that six commands delegate to.

**`high`, not `medium` — the round-down trigger does not fire.** `tasks.md` is written to the standard the
trigger describes (each task names the file, the section, the concrete edit, and an `rg` verification, and
`design.md` §§0–9 settle every judgment call including the two rejected alternatives), so on task detail
alone this would round to `medium`. It does not, because the effort rubric's own carve-out applies: the
trigger "does not fire when the risk is executional rather than design" — detail removes the risk of
*deciding* wrongly, not of getting a correctly-decided edit subtly wrong, and invariants keep their `high`
effort no matter how precisely the tasks are written. The residual risk here is precisely that: a
`fixDispatch` gate written as prose that reads permissively, a default that drifts to `dangerous`, or a
divergence-reporting obligation quietly dropped as redundant. Each is an executional slip against a hard
invariant, not a design gap.

**`xhigh` is one step too far.** There is no concurrency, no security surface, no data migration, no runtime
code, no config key, and no on-disk format in this slice; the spec deltas are already authored, so the
largest volume of text is not the implementer's to write; and the failure posture is a reuse of an existing
`opus.high`-and-note fallback rather than a new mechanism.
