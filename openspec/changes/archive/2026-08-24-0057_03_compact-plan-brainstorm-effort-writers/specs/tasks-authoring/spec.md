# tasks-authoring Specification Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
