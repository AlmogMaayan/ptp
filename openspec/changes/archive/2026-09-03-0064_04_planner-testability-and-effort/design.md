# Design — 0064_04_planner-testability-and-effort

## Decisions

**The two checkbox shapes and their grammar.** A checkbox is classified by whether it **changes
executable behavior** — the same "touches executable code" boundary the TDD skill's prose-contract
exemption already draws, reused, not redefined. A **behavior-changing** checkbox SHALL **end** its
`verify:` clause naming the specific **test file and test case** it adds or extends: a concrete path plus
the case's name/id (e.g. `verify: adds case "rejects empty root" to tests/cli/foo.json`). A bare
`verify: run the tests` / `the suite passes` does **not** satisfy the shape. A **prose-only** checkbox
(editing a `SKILL.md`, a `commands/*.md`, a spec delta) SHALL carry the literal marker
`[prose-exempt: <reader it binds>]`, naming who consumes the prose (e.g. `[prose-exempt: ptp-apply
agent]`). The marker parallels `0064_02`'s `{ …, exempt: "prose contract", reader }` evidence entry —
both name the **reader** the prose binds, one vocabulary across planner and apply. The gate /
final-verification exemption already in `ptp-writing-plans` is unchanged: a box that only gates names the
files it **verifies** and needs neither shape.

**Enforcement folds into the existing rubric, no ninth block condition.** `commands/review-plan.md`
resolves `tdd` **once** per pass via `ptp-workspace`'s forgiving layered read (default `advisory`),
exactly as `review.minSeverity` is resolved once. A behavior-changing checkbox carrying **neither** shape
is then, under `mandatory`, an instance of the rubric's **existing block-condition 5** (not verifiable by
a named automated check) → **High**, blocking, the finding quoting the offending checkbox and its fix;
under `advisory`, a **Medium** observation outside the block list — reported, never `WARN`/`FAIL`. The
closed, exhaustive eight-item block list (referenced by other review surfaces) is **not** extended; the
tdd key only re-classifies the same observation between High-inside-5 and Medium-outside. The check sits
beside the existing banned-manual-task sub-check within condition 5, mirroring its shape.

**Change 7's new round-down signal is genuine, not the dead one it replaces.** `commands/effort.md`'s
step-2 note and step-3 signal row key on "fine-grained TDD steps (multiple check/run/expect sub-steps per
logical unit)" / "detailed tasks.md with TDD steps written". `ptp-writing-plans/SKILL.md` **forbids**
splitting one deliverable into separate write-test / run-test / run-suite boxes, so a plan authored under
this contract can **never** contain those sub-steps: the signal fires on a shape that cannot exist — dead
logic. The replacement is a **checkable** signal over the same `tasks.md`: round the EFFORT dial down one
step when **every** behavior-changing checkbox already names its test case (Change 4's shape satisfied
everywhere it must be). Unlike counting forbidden sub-steps, this reads directly from the plan and
correlates with real well-specifiedness — each behavior change already pinned to a concrete test case
leaves the implementer transcribing, not deciding.

**No `effort-rubric` or `ptp-writing-plans` spec delta is owed.** `effort-rubric` pins the round-down
**trigger stated once in `commands/effort.md` step 4** — "tasks.md leaves no design judgment open" — which
this slice leaves byte-unchanged; it does **not** pin the step-2 note or the step-3 signal-row text
(confirmed: the spec carries no "fine-grained / TDD step / detailed tasks" wording). The refreshed row is
a **soft** calibration signal (the step-3 table is heuristic) feeding the unchanged governed trigger as a
concrete instance, so there is no drift. The two shapes are a `tasks-authoring` authoring rule the skill
**embodies** exactly as it embodies the manual-task ban (which the skill defers to `tasks-authoring`), so
the normative home is the `tasks-authoring` delta and the skill edit is additive documentation.

**File-collision avoidance (the shared-TDD-files situation).** `0064_02` **plans** to edit
`skills/ptp-test-driven-development/SKILL.md` (add `## Evidence`) and its `behavior-tests.md` (add
`red-green-record-shape` + a pressure test); those edits are not yet applied (live files are pre-`0064_02`).
This slice was originally expected to edit those same two files. Instead the fixture is placed where it
**binds correctly**: `scripts/ptp-skill-behavior-tests.js` evaluates each assertion against the **sibling**
`SKILL.md` of the fixture directory, and the `[prose-exempt: …]` marker lives in
`ptp-writing-plans/SKILL.md`, not the TDD skill. So the new assertion goes in a **new**
`skills/ptp-writing-plans/behavior-tests.md` (created to the same JSON-fence + pressure-test shape the TDD
fixture uses; the directory has none today). This slice's file set —
`ptp-writing-plans/{SKILL.md, behavior-tests.md}`, `commands/effort.md`, `commands/review-plan.md`,
`specs/tasks-authoring/spec.md` — shares **no file** with `0064_02`, so no textual collision can occur at
apply time in any order. The `0064_02` dependency is conceptual (tdd-consumption precedent + the shared
"reader" exemption vocabulary), enforced by the epic's slice order.

## Migration

Additive prose plus one new fixture file. An unset `tdd` reproduces today's review behavior (`advisory`).
Rollback = revert the four edits and delete `ptp-writing-plans/behavior-tests.md`. Version bump
(plugin/marketplace/README) is `0064_05`, out of scope.
