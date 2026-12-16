# tasks-authoring Specification

## ADDED Requirements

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
`commands/plan.md` rather than left to be inferred from the general requirement stated above. The
task in question is the one step 3 requires at the end of `tasks.md`, mapping to
`proposal.md > Success criteria`.

The final verification task SHALL map to the **automatable** success criteria. A success criterion
that cannot be automated — including one placed there by the relocation branch above — remains a
non-checkbox note in `proposal.md > Success criteria` and SHALL NOT be pulled back into the final
task.

#### Scenario: The final task is written against automatable criteria only

- **WHEN** `proposal.md > Success criteria` contains both automatable criteria and one relocated
  human-observation note
- **THEN** the final verification task in `tasks.md` covers the automatable criteria and does not
  require the human observation, leaving that note where it is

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
