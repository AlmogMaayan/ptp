## MODIFIED Requirements

### Requirement: tasks.md checkboxes are concise and carry their own automated verification

Each checkbox written into `openspec/changes/<id>/tasks.md` SHALL be a **concise, agent-executable action**
that names the edit to make and the automated check that proves it succeeded. The checkbox set SHALL be
dependency-ordered.

A checkbox SHALL NOT carry a rationale essay, a copy of a requirement or spec-delta text, a restatement of a
design decision, or any review history. Those facts are owned by `proposal.md`, the spec deltas, and
`design.md`; `tasks.md` references them rather than repeating them.

The checkbox count SHALL be treated as a **soft budget** in the range the compact artifact contract states,
exceeded only with an explicit reason — never as a hard truncation. Exact contracts, security invariants,
migrations, concurrency rules, and complex state machines may legitimately need more.

This requirement SHALL NOT weaken the unaided-completability rule, the named banned shapes, the ordered
substitute-then-relocate rule, or the final-verification-task rule stated elsewhere in this capability.
Compaction removes duplication, never verification.

Each checkbox SHALL additionally declare its testability through **exactly one of two shapes**, chosen by
whether the checkbox **changes executable behavior**:

- A checkbox that **changes executable behavior** SHALL end its `verify:` clause by **naming the specific
  test file and test case** it adds or extends — a concrete path plus the case's name or id — and SHALL NOT
  discharge the clause with a bare "run the tests" or "the suite passes" that names no case.
- A checkbox that **changes no executable behavior** — a prose-only edit to a `SKILL.md`, a `commands/*.md`,
  or a spec delta — SHALL instead carry the literal marker `[prose-exempt: <reader it binds>]`, where
  `<reader it binds>` names who or what consumes that prose.

A checkbox that only **gates** — an isolation check or the final-verification box — is exempt from both
shapes and names the files it verifies, unchanged. The two shapes apply under both resolved `tdd` values;
they change what a checkbox must **state**, not whether a plan is authored. The `ptp-review-plan` artifact
rubric (`commands/review-plan.md`) SHALL flag a behavior-changing checkbox carrying **neither** shape as a
finding whose severity is **High** when the resolved `tdd` value is `mandatory` and **Medium** when it is
`advisory`, resolving `tdd` through the forgiving layered read `ptp-workspace` owns.

#### Scenario: A verbose task is written as one concise checkbox

- **WHEN** the implementation plan calls for editing one command file and proving the edit landed
- **THEN** the checkbox names the file, the concrete edit, and the automated check (a grep assertion, a test,
  or an `npx -y openspec validate <change-id> --strict` run) — and does not restate why the edit was chosen

#### Scenario: Requirement text is referenced, not copied

- **WHEN** a task implements a requirement whose normative text lives in a spec delta
- **THEN** the checkbox points at the requirement rather than reproducing its SHALL prose, and the spec delta
  remains the only place that text appears

#### Scenario: A complex change exceeds the soft budget with a reason

- **WHEN** a migration change genuinely needs more checkboxes than the contract's budget
- **THEN** the extra checkboxes are written and the reason is stated, and no verification step is dropped to
  meet the budget

#### Scenario: A behavior-changing checkbox names its test file and case

- **WHEN** a checkbox changes executable behavior
- **THEN** its `verify:` clause ends by naming the specific test file and the test case it adds or extends,
  and a clause that only says "run the tests" without naming a case does not satisfy the shape

#### Scenario: A prose-only checkbox carries the prose-exempt marker

- **WHEN** a checkbox changes no executable behavior — a prose-only edit to a `SKILL.md`, a `commands/*.md`,
  or a spec delta
- **THEN** it carries the literal marker `[prose-exempt: <reader it binds>]` naming the reader that prose
  binds, and no test file or case is required of it

#### Scenario: A behavior-changing checkbox with neither shape is flagged by severity

- **WHEN** the `ptp-review-plan` rubric audits a behavior-changing checkbox that names no test case and
  carries no `[prose-exempt: …]` marker
- **THEN** it is flagged High under resolved `tdd: mandatory` (an instance of the rubric's existing
  not-verifiable block condition) and Medium under `tdd: advisory` (a reported, non-blocking observation)
