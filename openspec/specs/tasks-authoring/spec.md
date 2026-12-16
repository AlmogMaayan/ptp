# tasks-authoring Specification

## Purpose
TBD - created by archiving change 0053_01_no-manual-tasks-authoring. Update Purpose after archive.
## Requirements
### Requirement: The banned shapes include gates with no agent executor at all

The banned-shape vocabulary SHALL additionally name three shapes whose executor is not the implementing
agent under any substitution: an **operator database backup or restore**, a **service host the
repository has no test infrastructure for**, and a **deploy sign-off**. These SHALL be illustrations of
the executor test rather than an extension of a word blacklist.

Where such a gate is relocated under the existing substitute-else-relocate rule, the relocation SHALL
move the **full gate** into `proposal.md > Success criteria`, preserving every substantive assertion. A
short **pointer** naming where the gate went MAY remain in `tasks.md` as a non-checkbox line. The
pointer SHALL NOT be mistaken for the relocation: a note that still carries the gate's substance inside
`tasks.md` SHALL NOT count as a fix.

#### Scenario: A deploy sign-off is relocated with a pointer left behind

- **WHEN** a plan calls for a deploy sign-off that no agent can perform
- **THEN** the full gate is written into `proposal.md > Success criteria` and `tasks.md` retains at
  most a non-checkbox pointer naming where it went

#### Scenario: A substantive note left in tasks.md is not a fix

- **WHEN** a banned gate is demoted to a non-checkbox note that still carries its full substance inside
  `tasks.md`
- **THEN** that does not count as a fix, the relocation requiring the gate to move out of `tasks.md`

### Requirement: Every generated tasks.md checkbox is completable by the implementing agent unaided

Every checkbox task written into a generated `openspec/changes/<change-id>/tasks.md` SHALL be
completable by the implementing agent **unaided** — that is, the agent can both perform the task and
establish that it succeeded, using only the tools available to it in its own environment, without a
human performing, observing, or confirming any step.

"Establish that it succeeded" means: running a test, running a script or command and reading its exit
code or output, making an assertion about a file the agent can read, running
`npx -y openspec validate <change-id> --strict`, or driving an automated browser check. It does NOT
mean a person looking at a result.

`commands/plan.md` is the only ptp surface that authors `tasks.md`, so this requirement SHALL be
stated in `commands/plan.md` step 3's `tasks.md` bullet and restated as a line in that file's
`## Hard rules` block. `/ptp:plan-multiple` and `/ptp:full-plan` reach `tasks.md` only by delegating
to `/ptp:plan` and therefore inherit this requirement without carrying their own copy of it; neither
command file SHALL be edited to restate it.

#### Scenario: A task requiring a human is not written

- **WHEN** `/ptp:plan` composes `tasks.md` and the implementation plan contains a verification step
  that only a human could perform or confirm
- **THEN** that step is NOT emitted as a `tasks.md` checkbox; it is instead substituted or relocated
  per the substitution requirement below

#### Scenario: An automatable task is written normally

- **WHEN** the verification step can be performed and checked by the implementing agent — a test, a
  script, a command's exit code, a file assertion, an `openspec validate` run, or an automated
  browser check
- **THEN** it is emitted as an ordinary `tasks.md` checkbox, unchanged from today's behavior

#### Scenario: The delegating commands inherit the rule

- **WHEN** `/ptp:plan-multiple` or `/ptp:full-plan` produces slice artifacts by delegating each slice
  to `/ptp:plan`
- **THEN** each slice's `tasks.md` is bound by this requirement through that delegation, and neither
  `commands/plan-multiple.md` nor `commands/full-plan.md` contains its own statement of the rule

### Requirement: The banned task shapes are named explicitly

The authoring rule SHALL name the banned shapes rather than relying on a general principle alone,
because a general principle ("each task should be independently verifiable") is what the surface
carried before this capability and it did not prevent the defect.

The named vocabulary SHALL include, at minimum: **manual QA**; **manual or exploratory testing**;
**"manually verify"**; **"verify by hand"**; **"check in the browser"**; **"have a human confirm"**;
**"ask the user to try"**. The list SHALL be published as **exemplary, not exhaustive** — any
paraphrase carrying the same meaning is equally banned — so that a task avoiding every listed phrase
while still requiring a human (for example, "confirm the layout looks right") is recognized as a
violation.

The rule SHALL be phrased around **what the implementing agent is asked to do**, never as a match
against banned substrings. A task whose subject matter merely mentions manual operation — implementing
a manually-triggered code path, or a test asserting a by-hand fallback behaves correctly — is NOT a
violation, because the implementing agent can complete it unaided.

#### Scenario: A listed shape is recognized

- **WHEN** a candidate task reads "Manually verify the rendered output in the browser"
- **THEN** it is recognized as a banned shape and is substituted or relocated before `tasks.md` is
  written

#### Scenario: An unlisted paraphrase is still banned

- **WHEN** a candidate task reads "Confirm the layout looks right", matching none of the listed
  phrases
- **THEN** it is still a violation, because completing it requires a human to observe the result

#### Scenario: A task about manual functionality is permitted

- **WHEN** a candidate task reads "Add a test asserting the manual receiver-stop path logs a warning"
- **THEN** it is permitted and written as an ordinary checkbox, because the implementing agent can
  write and run that test unaided — the word "manual" describes the subject matter, not the actor

### Requirement: Manual-verification intent is substituted, and only otherwise relocated — never deleted

When a planned verification step would produce a banned shape, its **intent** SHALL be preserved
through an ordered two-branch rule, applied in this order:

1. **Substitute.** Rewrite the step as an automated equivalent the implementing agent can run and
   read the result of — a test, a script, an assertion, an `npx -y openspec validate <change-id>
   --strict` run, or an automated browser check. The step remains a `tasks.md` checkbox.
2. **Relocate.** If and only if no automated equivalent exists, move the intent **out of `tasks.md`**
   into `proposal.md > Success criteria`, recorded as a plain **non-checkbox** note (prose or a
   plain bullet, never a `- [ ]` item).

Silently dropping the intent SHALL NOT be an outcome of either branch.

Under the compact artifact contract, `proposal.md > Success criteria` is a **conditional** section: it is
absent from a proposal that needs it for nothing. When branch 2 fires and the section is absent, the writer
SHALL **create** it for the relocated note. The section's conditionality SHALL therefore never be read as
removing the relocation target, and the "intent is never deleted" guarantee SHALL hold whether or not the
proposal already carried the section. A proposal SHALL NOT carry the section populated with "None" merely to
keep a landing place available.

The relocated note SHALL NOT be a checkbox anywhere it lands, so that no agent treats it as a box it
must tick and `commands/apply.md` step 4's "all tasks checked" completion gate remains satisfiable.

#### Scenario: Substitution is available and is preferred

- **WHEN** the intent is "check that the config editor preserves unrelated keys" and an automated
  assertion over the written file can express it
- **THEN** branch 1 applies: the task is written as an automated assertion checkbox in `tasks.md`,
  and nothing is relocated

#### Scenario: No automation exists, so the intent relocates

- **WHEN** the intent is "a human should confirm the new banner reads naturally" and no automated
  equivalent exists
- **THEN** branch 2 applies: no `tasks.md` checkbox is written for it, and the intent is recorded in
  that change's `proposal.md > Success criteria` as a non-checkbox note

#### Scenario: The relocation target is created when it does not exist

- **WHEN** branch 2 fires for a change whose compact `proposal.md` carries no `## Success criteria` section
- **THEN** the writer adds that section to `proposal.md` and records the note there, rather than dropping the
  intent or leaving it in `tasks.md` as a checkbox

#### Scenario: The section is omitted when nothing needs it

- **WHEN** every planned verification step is automatable and no observable outcome needs its own record
- **THEN** `proposal.md` carries no `## Success criteria` section at all, and it is not emitted with "None"

#### Scenario: The relocated note is never a checkbox

- **WHEN** a verification intent has been relocated into `proposal.md > Success criteria`
- **THEN** it appears there as prose or a plain bullet and NOT as a `- [ ]` item, so the change's
  "all tasks checked" completion gate is unaffected by it

#### Scenario: Intent is never discarded

- **WHEN** neither an automated equivalent nor a checkbox is written for a planned verification step
- **THEN** a corresponding note exists in `proposal.md > Success criteria` — the step is never
  omitted from every artifact

### Requirement: The final verification task is itself automatable

The final "verification" task mandated by `commands/plan.md` step 3 SHALL itself be subject to this
capability's authoring ban, and that ban SHALL be restated explicitly at the mandate in
`commands/plan.md` rather than left to be inferred from the general requirement stated above.

The final verification task SHALL name the automated checks the implementing agent can actually run. Where
the change's `proposal.md` carries a `## Success criteria` section, the final task SHALL cover that
section's **automatable** criteria. A success criterion that cannot be automated — including one placed
there by the relocation branch above — remains a non-checkbox note in `proposal.md > Success criteria` and
SHALL NOT be pulled back into the final task. Where the proposal carries no such section, the final task
SHALL still be written, naming the automated checks the change's own verification depends on.

#### Scenario: The final task is written against automatable criteria only

- **WHEN** `proposal.md > Success criteria` contains both automatable criteria and one relocated
  human-observation note
- **THEN** the final verification task in `tasks.md` covers the automatable criteria and does not
  require the human observation, leaving that note where it is

#### Scenario: A proposal without the section still gets a final task

- **WHEN** a change's compact `proposal.md` carries no `## Success criteria` section
- **THEN** `tasks.md` still ends with a verification task naming the automated checks — the strict
  `openspec validate` run and any test or assertion the change depends on

#### Scenario: A blanket final task is not written

- **WHEN** the final task would otherwise read "Verify all success criteria are met" while at least
  one criterion is not automatable
- **THEN** that blanket task is not written; the final task instead names the automated checks the
  implementing agent can actually run

### Requirement: The ban binds authoring only and preserves the downstream manual-only recovery path

This capability SHALL constrain the authoring of new `tasks.md` files only. It SHALL NOT retroactively
rewrite, re-check, or invalidate any existing or archived change whose `tasks.md` already contains a
manual-only task.

The existing downstream recovery machinery for such changes SHALL be preserved intact and SHALL NOT
be removed, weakened, or bypassed by this capability. Specifically: `commands/apply.md`'s requirement
that a checkbox be flipped to `[x]` only after the task's acceptance condition has actually been
verified — and therefore the apply agent's refusal to check off a manual-only box — remains in force;
and `/ptp:backlog-continue` together with `skills/ptp-backlog-continue/` remains the recovery path for
an epic halted by such a refusal.

`skills/ptp-review-loop/`'s manual-check / tests-required finding filter is outside this capability's
scope and SHALL NOT be modified by it.

#### Scenario: A legacy change is untouched

- **WHEN** an existing change's `tasks.md` already contains a manual-only verification task
- **THEN** this capability changes nothing about that change — its task text, its checkbox states,
  and its handling by `/ptp:apply` are all exactly as they were

#### Scenario: The apply-time refusal still fires

- **WHEN** an apply agent encounters a manual-only task in a legacy change's `tasks.md`
- **THEN** it still refuses to check that box off, exactly as `commands/apply.md` requires, and the
  epic halts rather than being rubber-stamped

#### Scenario: The recovery command still exists

- **WHEN** an epic has halted on such a refusal
- **THEN** `/ptp:backlog-continue` and `skills/ptp-backlog-continue/` remain available and unmodified
  as its recovery path

#### Scenario: The review-loop finding filter is not modified

- **WHEN** this capability is applied
- **THEN** it makes no edit of its own to `skills/ptp-review-loop/SKILL.md`'s manual-check /
  tests-required drop, that filter's treatment being owned elsewhere. This is a constraint on **this
  capability's** edits, not an assertion that the file never changes — another capability may modify
  the filter on its own authority without violating this requirement.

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

### Requirement: A render-affecting checkbox names its browser-engine test

When a `tasks.md` checkbox is render-affecting (per the trigger `ptp-test-driven-development` defines), its executable-behavior testability shape SHALL name a browser-engine test file and case — not a jsdom or happy-dom test file — consistent with the existing "names the specific test file and test case" testability-shape requirement, and SHALL reflect that test's RED→GREEN pair.

An automated browser test SHALL be a permitted executor for a render-affecting checkbox; this
requirement narrows which test file the executable-behavior shape may name and SHALL NOT be read as
extending the manual-task ban to automated browser checks.

#### Scenario: A render-affecting checkbox names a browser-engine test

- **WHEN** a `tasks.md` checkbox is render-affecting
- **THEN** its `verify:` clause names a browser-engine test file and case, and a jsdom/happy-dom test
  file does not satisfy this shape for that checkbox

#### Scenario: An automated browser test is not a banned manual step

- **WHEN** a render-affecting checkbox's `verify:` clause names an automated browser test the
  implementing agent runs and reads itself
- **THEN** this is not treated as a banned manual-verification shape

