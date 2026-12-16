# Brainstorm — 0053_02_manual-finding-filter-carveout

## Context

The shared review loop drops a class of findings before convergence is computed. The rule lives in
exactly one place, `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` step **(c1) Manual-check /
tests-required drop** (lines ~597–606), is stated as a spec obligation inside
`E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md` (the `Review-loop convergence threshold
resolved from review.minSeverity` requirement, which orders (c1) before the severity partition and
declares the manual-check / tests-required filter otherwise unchanged), and is restated for the
code-review agent in `E:\git\AlmogMaayan\ptp\agents\ptp-review.md` — twice: the Phase 1 **Filter
(two parts, applied in this order)** bullet (lines ~162–178) and the Phase 2 "**same two-part
Filter**" sentence (line ~205).

Today (c1) drops a finding when its *suggested fix* consists only of a phrase from two vocabularies:

- `manually verify`, `needs manual QA`, `manual check required`, `verify by hand`
- `should be covered by a test`, `add a regression test`, `test required`, `needs a test`

Epic 0053 introduces a new authoring rule: a change's `tasks.md` must never contain manual-QA /
manual-test / "manually verify" checkboxes. Slice `0053_01_no-manual-tasks-authoring` establishes the
ban and its `tasks-authoring` capability (the banned-shape vocabulary). Slice
`0053_03_plan-review-manual-task-rubric` will teach the plan-review rubric to emit a finding when a
`tasks.md` violates it.

The gap this slice closes: a finding of the shape *"task 4 in `tasks.md` reads `- [ ] Manually verify
the receiver comes up` — a banned manual-QA task"* is, read literally, a finding whose text is
saturated with (c1)'s first vocabulary. A reviewer applying (c1) as written would plausibly drop it,
and the whole 0053 rule would then be unenforceable at the exact moment it fires. The existing
carve-out sentence ("a finding that names a concrete code or artifact defect **AND** additionally
mentions a missing test stays in scope") is about the *test* vocabulary and does not obviously cover
this case, because here the manual-check phrase is not the *remedy* — it is the *subject*.

## Assumptions

1. **Slice ordering.** `0053_01` ships first and owns the banned-shape vocabulary (`tasks-authoring`
   capability). This slice references that vocabulary by name but does not restate it, and states its
   carve-out in a *structural* form (subject-vs-remedy) that stays correct however `0053_01` words the
   ban. Assumed so the two slices cannot drift on the enumeration of banned phrasings.
2. **Ships independently of any emitter.** No rubric yet emits the finding (that is `0053_03`). This
   slice is a boundary clarification of an already-shipped filter and is correct with zero emitters,
   the same way the existing "defect + missing test" carve-out is correct whether or not a reviewer
   ever produces such a finding.
3. **Kind-agnostic.** (c1) is shared by all four `kind` values. The carve-out is written into the
   shared step and therefore applies to `artifact` reviews (where the finding will actually be
   emitted) and to `code` reviews alike, with no per-kind branch. Assumed because (c1) has never been
   per-kind and introducing a kind branch would be a larger change than the clarification warrants.
4. **Command-level one-liners stay untouched.** Eleven `commands/*.md` files carry a one-line
   restatement ("do not count findings whose only suggested remediation is a manual check or a
   missing test against convergence"). Those remain *true* under the carve-out — a banned-manual-task
   finding's remediation is an artifact edit, not a manual check — so they need no edit. Assumed so
   the blast radius stays at the three files the slice scope names.

## Options considered

### Option A — Subject-vs-remedy carve-out written into (c1), the spec, and both agent restatements *(chosen)*

Add to (c1) an explicit exclusion: a finding whose **subject** is a banned manual-task line inside the
change's `tasks.md` is NOT dropped, because its remedy is a concrete artifact edit (delete the task,
or replace it with an automatable one) rather than a request that a human go check something. Mirror
the exclusion as an ADDED requirement in the `review-loop` spec and in the two `agents/ptp-review.md`
restatements of the two-part Filter.

- **Risk:** low. Narrows a drop; a narrowed drop can only *keep* findings, never lose them. The worst
  case is a reviewer keeping a finding it would previously have dropped — which then goes through
  Confirm, where a wrong keep is rejected.
- **Effort:** low. Three files plus a spec delta; no behavior code, no tests to write (the repo ships
  prose contracts, not executable review code).
- **Reversibility:** high. Deleting the added paragraphs restores today's text exactly.
- **Blast radius:** one shared step read by every `/ptp:*-loop` and both `-full` orchestrators.
  Contained because the change is purely subtractive on the drop set.

### Option B — Do nothing; rely on the existing "defect + missing test" sentence

Argue that the existing sentence ("names a concrete artifact defect AND additionally mentions a
missing test stays in scope") already covers it.

- **Tradeoff:** zero effort, zero risk of drift — but it does not actually cover the case. That
  sentence is scoped to the *test* vocabulary and to findings that *additionally* mention a test; the
  banned-manual-task finding is a *manual-check-vocabulary* finding whose manual-check phrase is
  quoted evidence, not a remedy. Leaving the reading to chance means the 0053 ban is enforceable only
  by luck, which is precisely the failure this slice exists to prevent.
- **Rejected:** the rule the epic introduces must be enforceable, not probabilistically enforceable.

### Option C — Key the drop on the finding's target file: (c1) never applies to findings located in `tasks.md`

Make the drop location-sensitive — any finding whose cited location is the change's `tasks.md` is
exempt from (c1) wholesale.

- **Tradeoff:** simplest possible predicate (one path test, no judgment) and trivially mechanical to
  apply. But it is far too broad: a legitimate "you should add a task that writes a regression test"
  suggestion against `tasks.md` — exactly the pure test-suggestion (c1) exists to drop — would
  survive and start blocking convergence. It would also silently change behavior for artifact reviews
  that have nothing to do with epic 0053.
- **Rejected:** over-broad. It buys mechanical simplicity by breaking the filter's stated purpose.

## Recommendation

**Option A.** It is the only option that makes the new rule enforceable without widening the change's
reach beyond the one sentence that needed sharpening. The subject-vs-remedy distinction is also the
*correct* framing of the underlying filter: (c1) has always been about what the finding asks *you* to
do, never about which words appear in it. Stating that explicitly improves the filter independently
of epic 0053.

## Design sketch

Three edit sites, one idea:

1. **`skills/ptp-review-loop/SKILL.md` (c1)** — after the existing "defect + missing test" carve-out
   sentence, add a second carve-out paragraph for the banned-manual-task case, with the
   subject-vs-remedy test stated in one sentence and a pointer to the `tasks-authoring` capability for
   the banned shapes.
2. **`openspec/specs/review-loop/spec.md`** (via this change's delta) — an ADDED requirement stating
   the carve-out as a SHALL, with scenarios for: the carve-out firing, the pure manual suggestion
   still being dropped, and the pure test suggestion still being dropped.
3. **`agents/ptp-review.md`** — extend the Phase 1 Filter part-1 bullet with the same exclusion, and
   make the Phase 2 "same two-part Filter" sentence carry the exclusion by reference so it cannot
   drift.

## Risks

- **Over-broad reading.** A reviewer could stretch "subject is a manual task line" to any finding that
  quotes a manual-sounding phrase. Mitigated by anchoring the exclusion to two conjunctive conditions:
  the subject is a line *inside the change's `tasks.md`*, **and** the remedy is an edit to that file.
- **Drift with 0053_01's vocabulary.** Mitigated by referencing `tasks-authoring` rather than copying
  its enumeration.
- **Drift between the three restatements.** Mitigated by making the Phase 2 restatement in
  `agents/ptp-review.md` reference Phase 1's Filter rather than re-enumerate it, and by keeping the
  skill the single source of truth that the spec and agent both point at.

## Success criteria

- (c1) in the skill, the `review-loop` spec, and both `agents/ptp-review.md` restatements each carry
  the carve-out, and no two of them state a different test for it.
- The existing drop of pure "verify by hand" / "add a test" suggestions with no defect pointer is
  textually unchanged.
- `npx -y openspec validate 0053_02_manual-finding-filter-carveout --strict` passes.
