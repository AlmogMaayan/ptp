# Brainstorm — 0064_04_planner-testability-and-effort

## Decision

Land two planner-side testability rules and refresh one dead effort signal, all keyed off the `tdd`
key `0064_01` landed:

1. **Two checkbox shapes (Change 4, structural, applies under both `tdd` values).** A checkbox that
   changes executable behavior MUST end its `verify:` clause by naming the **specific test file and
   test case** it adds or extends (not a bare "run tests"). A checkbox that changes **no** executable
   behavior (prose-only: a `SKILL.md`, a `commands/*.md`) MUST instead carry the literal marker
   `[prose-exempt: <reader it binds>]`, naming who consumes that prose. The normative rule lands in
   `openspec/specs/tasks-authoring/spec.md` (MODIFIED requirement); it is embodied in
   `skills/ptp-writing-plans/SKILL.md`; and `commands/review-plan.md` flags a behavior-changing
   checkbox carrying **neither** shape — **High** under `tdd=mandatory` (an instance of the rubric's
   existing block-condition 5), **Medium** under `tdd=advisory` (a reported, non-blocking
   observation).

2. **Effort round-down trigger replacement (Change 7, structural).** `commands/effort.md`'s step-3
   signal row (line ~58) and step-2 note (line ~38) currently key on "fine-grained TDD steps /
   detailed tasks.md with TDD steps written". `skills/ptp-writing-plans/SKILL.md` already forbids
   splitting one deliverable into separate write-test / run-test / run-suite checkboxes, so a plan
   authored under this contract can never contain those fine-grained sub-steps — the signal is dead.
   Replace it with a live, checkable one: round the EFFORT dial down one step when **every**
   behavior-changing checkbox in `tasks.md` already names its added/extended test case (Change 4's
   shape satisfied everywhere it must be) — a genuine signal the plan is unusually well-specified.

3. **Fixture (RED→GREEN).** One new `requires` assertion for the `[prose-exempt: …]` marker, placed
   in a **new** `skills/ptp-writing-plans/behavior-tests.md` (created following the existing
   `skills/ptp-test-driven-development/behavior-tests.md` shape), so it binds the SKILL.md that
   actually documents the marker.

## The 0064_02 collision situation, and how it is avoided

The slice brief warned that `0064_02` plans to edit `skills/ptp-test-driven-development/SKILL.md`
(add an `## Evidence` section) **and** `skills/ptp-test-driven-development/behavior-tests.md` (add a
`red-green-record-shape` assertion + an "advisory is not silence" pressure test), and that this slice
was originally expected to edit those **same two files further**. Those `0064_02` edits are still only
plans (its `tasks.md` checkboxes 5.1/5.2); the **live** files on disk are pre-`0064_02` state
(confirmed: `skills/ptp-test-driven-development/SKILL.md` has no `## Evidence`, its `behavior-tests.md`
has 19 assertions and no `red-green-record-shape`).

**Resolution — placement, not merge.** The `[prose-exempt: …]` marker is defined by
`ptp-writing-plans` / `tasks-authoring`, **not** by the TDD skill. The behavior-tests runner
(`scripts/ptp-skill-behavior-tests.js`, `evaluateFixture`) evaluates every assertion against the
**sibling** `SKILL.md` of the fixture's own directory. So a prose-exempt assertion placed in the TDD
skill's fixture would (wrongly) bind the TDD `SKILL.md`, which never documents the marker. The correct
home is `skills/ptp-writing-plans/behavior-tests.md`, binding `skills/ptp-writing-plans/SKILL.md` —
which is exactly where Change 4 adds the marker. `skills/ptp-writing-plans/behavior-tests.md` does not
exist today (only `SKILL.md` + `pressure-tests.md`), so creating it is warranted and the fixture
paragraph of the brief authorizes it.

This placement means **this slice touches zero files that `0064_02` touches** — its file set is
`skills/ptp-writing-plans/SKILL.md`, `skills/ptp-writing-plans/behavior-tests.md` (new),
`commands/effort.md`, `commands/review-plan.md`, and `openspec/specs/tasks-authoring/spec.md`;
`0064_02`'s is `agents/ptp-apply.md`, `commands/apply.md`, `scripts/ptp-test.js`,
`skills/ptp-test-driven-development/{SKILL.md,behavior-tests.md}`, `tests/cli/*`,
`specs/stage-records/spec.md`. No shared file, so no textual collision at apply time regardless of
apply order. The dependency on `0064_02` is therefore **conceptual, not file-level**: this slice
reuses `0064_02`'s tdd-consumption precedent (forgiving layered read, default `advisory`) and parallels
its `{ …, exempt: "prose contract", reader }` evidence entry with the `[prose-exempt: <reader>]`
checkbox marker (both name a bound **reader**). Slice order still applies `0064_01` → `0064_02` → …
→ this slice, per the epic, which satisfies the tdd-key dependency.

## Alternatives considered

- **Put the assertion in the TDD skill's `behavior-tests.md` (original brief framing).** Rejected:
  wrong bind target (TDD `SKILL.md` never documents the marker), and it reintroduces the file
  collision with `0064_02`. The brief explicitly hands this call to judgment.
- **A new blocking condition 9 in `commands/review-plan.md`.** Rejected: the rubric's block list is a
  **closed, exhaustive eight** referenced by other surfaces. The missing-shape finding folds cleanly
  into existing condition 5 ("not verifiable by an automated check") under `mandatory` (High), and is
  a Medium observation under `advisory` — no new block-list entry, list stays eight.
- **An `effort-rubric` spec delta for Change 7.** Rejected as unnecessary: the `effort-rubric` spec
  pins the round-down **trigger** stated once in `commands/effort.md` step 4 ("leaves no design
  judgment open"), which this slice leaves **unchanged**; it does not pin the step-2 note or the
  step-3 signal-row text (confirmed by grep — no "fine-grained / TDD step / detailed tasks" text in
  the spec). The refreshed signal is a concrete instance feeding the unchanged governed trigger, so
  no delta is owed and none is created. design.md records this so a reviewer sees no drift.
- **A `ptp-writing-plans` spec delta.** Rejected: the two shapes are a `tasks-authoring` authoring
  rule embodied in the skill exactly as the manual-task ban is (the skill defers manual-task detail to
  `tasks-authoring`). The normative home is the `tasks-authoring` delta; the skill edit is additive
  documentation that violates no `ptp-writing-plans` requirement.

## Assumptions

- **A1.** The `tasks-authoring` capability is the right normative home for the two shapes (brief-
  directed); the MODIFIED requirement is *tasks.md checkboxes are concise and carry their own
  automated verification*, whose subject (naming the automated check) the shapes refine.
- **A2.** `commands/review-plan.md` is the sole author of the artifact rubric (its own text says so);
  `0064_03` touches `review-loop` / `codex-review` (code review), not `review-plan`, so there is no
  review-side collision either.
- **A3.** Change 7's new signal is a **soft** calibration signal (step-3 table is heuristic), a proxy
  for well-specifiedness, not a redefinition of the governed step-4 trigger; leaving step 4 intact
  keeps `effort-rubric` consistent.
- **A4.** `ptp-writing-plans/SKILL.md` is the documented over-500-word budget exception, so Change 4's
  additive text does not need a new budget marker there; the new fixture assertion lives in
  `behavior-tests.md` (not a `SKILL.md`), which the runner does not budget-check.
- **A5.** Autonomous mode: no clarifying questions; the placement/severity calls above are recorded
  here and carried into design.md.
