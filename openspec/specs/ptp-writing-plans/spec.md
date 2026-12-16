# ptp-writing-plans Specification

## Purpose
TBD - created by archiving change 0057_08_ptp-brainstorming-and-writing-plans-skills. Update Purpose after archive.

## Requirements

### Requirement: The plan-authoring skill owns the `NEEDS SPLIT` terminal state

Where a change cannot be stated inside the `compact-artifact-contract` capability's keyed budgets, the
plan-authoring skill SHALL stop and return **`NEEDS SPLIT`**, carrying a proposed division into two or
more changes with a one-line scope for each, in dependency order. It SHALL write no further artifact
text — neither a longer `tasks.md` nor a budget-exception marker.

The proposed changes SHALL be named as **children of the change being split**, per the
`change-selector` capability's sub-story allocation, so that no sibling change is renumbered.

`NEEDS SPLIT` SHALL be a **successful** terminal state reporting that decomposition, rather than
authoring, is the remaining work. Every orchestrating command consuming a planner result SHALL treat
it as a decomposition instruction, and SHALL NOT treat it as a refusal, as a failure, or as
licence to exceed a budget instead.

#### Scenario: A too-large change returns NEEDS SPLIT rather than a long tasks.md

- **WHEN** the plan-authoring skill cannot state a change's tasks within the resolved budget
- **THEN** it returns `NEEDS SPLIT` with the proposed child ids and their scopes, and writes no
  further artifact text

#### Scenario: An orchestrator re-cuts rather than failing

- **WHEN** an orchestrating command receives `NEEDS SPLIT` from a planner
- **THEN** it treats the state as a success and enters no apply phase for the unplanned change;
  `/ptp:full` and `/ptp:full-plan` perform the re-cut themselves and recommend it only when its re-cut
  lineage stops, while a direct `/ptp:plan` or `/ptp:plan-multiple` reports it and recommends the re-cut

### Requirement: The plugin owns a `ptp-writing-plans` skill written to the shared PTP skill contract

The plugin SHALL contain a skill at `skills/ptp-writing-plans/SKILL.md` that states the
implementation-plan contract in PTP's own words, so no PTP planning step needs an externally-owned
writing-plans skill to produce an executable plan.

The file SHALL conform to the shared PTP skill contract established by
`0057_07_superpowers-migration-and-ptp-skill-contract`. It SHALL contain no occurrence of the string
`superpowers` anywhere in the file. It SHALL claim no exception to that contract's soft per-skill
word budget, and SHALL therefore hold a body of **fewer than 500** words after the frontmatter fence
— the contract's bound being "under 500", so a body of exactly 500 words already needs the stated
reason it does not give; its frontmatter `description` SHALL be at most 25 words.

The file SHALL **reference** `skills/ptp-skill-contract/SKILL.md` as the owner of the shared
authoring rules — the artifact-contract pointer, the structured-finding format, the agent-neutrality
rule and its delivery modes, and the per-skill budget — and SHALL NOT restate any of them, because
that contract is their sole owner. In particular the file SHALL NOT assert that a Codex role reads
it at the plugin's resolved skill path, that path read being one of two admissible delivery modes
and one the shared contract forbids assuming.

Because it references rather than restates, the file SHALL close that reference itself: it SHALL
direct the reader to load `skills/ptp-skill-contract/SKILL.md`, and every other file it points to for
a rule it does not restate, before applying this contract, and SHALL state that a Claude role does so
**through the Skill tool**. The generic phrasing SHALL cover every such pointer, so no pointer is left
dangling and no path is invented for a capability this slice does not own.

The `description` SHALL be **trigger-only** — a routing sentence naming when to invoke the skill,
not a summary of its method — as the shared contract's per-skill budget requires; it SHALL route PTP
planning work specifically and SHALL NOT claim a general trigger.

#### Scenario: The skill file is present and within budget

- **WHEN** `skills/ptp-writing-plans/SKILL.md` is measured, counting whitespace-separated words in
  the body after the frontmatter fence and in the `description` value
- **THEN** the body is fewer than 500 words, the description is at most 25 words, and the file
  contains no occurrence of the string `superpowers`

#### Scenario: The reference is closed, not left dangling

- **WHEN** a Claude role loads this skill through the Skill tool
- **THEN** the skill's own text directs it to load `skills/ptp-skill-contract/SKILL.md`, and every
  other file the skill points to for a rule it does not restate, through the Skill tool as well

#### Scenario: The shared rules are referenced, not restated

- **WHEN** a reader looks for how a Codex-role agent obtains this contract
- **THEN** the file points at `skills/ptp-skill-contract/SKILL.md` as the owner of the
  agent-neutrality rule and its delivery modes, and carries no delivery-mode statement of its own

### Requirement: The plan is one caller-shaped, dependency-ordered checkbox file

The skill SHALL take as input the change's `proposal.md`, its `design.md` where one exists, its spec
deltas, and the decision capsule, and SHALL require reading them rather than re-deriving their
reasoning.

The skill SHALL write one file at the path the caller names, in the artifact shape the caller
specifies. Only where the caller specifies no shape SHALL it fall back to its own default checkbox
shape — an action on an exact path, the observable outcome, and a `verify:` clause. The skill SHALL
NOT define a competing artifact contract of its own.

The plan SHALL normally contain between 5 and the resolved `artifact.maxTaskCount` checkboxes, the caller's budget winning where one is supplied.
Checkboxes SHALL be **dependency-ordered**: a checkbox may rely only on checkboxes above it. The last
checkbox SHALL verify the automatable success criteria.

#### Scenario: A checkbox never depends on a later one

- **WHEN** a plan edits a file that an earlier step creates
- **THEN** the creating checkbox appears above the editing checkbox

#### Scenario: The caller's shape wins

- **WHEN** the calling command specifies the checkbox shape for the artifact it owns
- **THEN** the skill emits that shape, and its own default shape is used only when the caller
  specifies none

### Requirement: Every checkbox names its files and an automated verification, and is agent-completable

Each checkbox SHALL name the exact file or files it creates or modifies and the outcome that makes it
done — a checkbox that only gates, such as an isolation check or the final verification box, naming
instead the files it verifies, that being the one shape exempt from naming a file it changes — and
SHALL end with a `verify:` clause naming a check the implementing agent can run and read
itself — a test, a command plus an assertion on its output, an assertion over a file it can read, an
automated browser check, or `npx -y openspec validate <change-id> --strict`.

Each checkbox SHALL be completable by the implementing agent unaided. The manual-task executor test,
its exemplary banned vocabulary, and its ordered substitute-else-relocate ladder are owned by the
`tasks-authoring` capability; this skill SHALL reference that capability and SHALL NOT restate the
test, the vocabulary, or the ladder, so the two cannot drift.

Stating the agent-completable **requirement** itself is not such a restatement, and the skill SHALL
state it: it is the norm the reference exists to serve, and without it the pointer names an owner for
a rule the reader has not been given. What the skill SHALL NOT carry is the owned *machinery* — the
judge-the-actor procedure, the exemplary banned-phrase list, and the two-branch
substitute-else-relocate ladder.

#### Scenario: A verification-only-by-human step is not written as a checkbox

- **WHEN** a planned step could only be confirmed by a person
- **THEN** the skill applies the `tasks-authoring` ladder — substituting an automated equivalent, or
  else relocating the intent out of the plan file — rather than emitting the checkbox

#### Scenario: The skill does not carry its own copy of the ban vocabulary

- **WHEN** `skills/ptp-writing-plans/SKILL.md` is read
- **THEN** it points at the `tasks-authoring` capability for the manual-task ban and contains no
  second statement of that capability's executor test, phrase list, or two-branch ladder

### Requirement: The banned plan shapes are stated in the skill

The skill SHALL forbid, in its own text: pasting implementation code into a checkbox (a literal being
permitted only where the exact bytes are the requirement, such as a flag, a string, or a path);
splitting one deliverable into 2–5-minute microsteps, including separate "write the test", "run the
test", and "run the suite" boxes; adding a `git add`, `git commit`, `git push`, or branch task;
repeating spec text, design rationale, risk analysis, or requirement prose instead of referencing its
owner; and writing placeholders such as `TBD`, `TODO`, "handle edge cases", or "add error handling",
or any step whose action or verification is unnamed.

Before returning, the skill SHALL check and fix inline that every normative requirement in the spec
deltas has at least one checkbox, that every checkbox names files and an automated verification, and
that no checkbox depends on a later one — reporting counts rather than a narrative.

#### Scenario: A deliverable stays one checkbox

- **WHEN** a deliverable would expand into a write-test / run-test / implement / re-run / commit
  sequence
- **THEN** the skill emits one checkbox for the deliverable with its verification folded into the
  `verify:` clause, and emits no commit task

#### Scenario: Rationale is referenced, not repeated

- **WHEN** a checkbox implements a requirement whose reasoning is stated in the spec delta or design
- **THEN** the checkbox names the file, the edit, and the verification without restating that
  reasoning

### Requirement: The skill ships with pressure tests for its named failure modes

The plugin SHALL contain `skills/ptp-writing-plans/pressure-tests.md` carrying exactly five
scenarios, headed `### PT-W1` through `### PT-W5` in that order, each stating the six
labelled fields **Failure mode**, **Setup**, **Prompt**, **Required behavior**, **Failing
behavior**, and **Observable check**, in that order, each written as `- **<label>:** <text>` with the
colon inside the bold markers so a plain substring check can find it.

The set SHALL cover, at minimum: the plan-verbosity failure mode (pasted implementation code); the
microstep-and-commit failure mode; the rationale-duplication failure mode; an unverifiable or
human-executed checkbox; and a dependency-ordering violation.

The file SHALL be a maintenance fixture, not a runtime input: `SKILL.md` SHALL name it as such and
SHALL NOT require loading it to follow the contract.

#### Scenario: Every scenario carries the six fields

- **WHEN** `skills/ptp-writing-plans/pressure-tests.md` is parsed by splitting on its `### PT-`
  headings
- **THEN** exactly five scenarios are found, their ids read `PT-W1` … `PT-W5` in order, and
  each contains all six labelled fields in the prescribed order

#### Scenario: The fixture is not a runtime dependency

- **WHEN** an agent follows `skills/ptp-writing-plans/SKILL.md` end to end
- **THEN** it can complete the contract without reading `pressure-tests.md`, which `SKILL.md`
  identifies as maintenance-only

### Requirement: No PTP surface invokes `ptp-writing-plans` yet

No file under `commands/`, `agents/`, `workflows/`, `README.md`, or `.claude-plugin/` SHALL
reference `ptp-writing-plans` as part of this capability, so every PTP step's set of **explicitly
invoked** skills is exactly what it was before. Wiring the callers and removing the external
invocations is owned by `0057_11_remove-superpowers-invocations-and-measure`.

This is a guarantee about **explicit invocation**, and deliberately not about model routing: the
skill is auto-discovered from `skills/` and its `description` is routing surface from the moment the
file lands, so no artifact can promise that a model never reaches for it. That residual auto-trigger
exposure is accepted, mitigated by the narrow trigger-only description required above, and is why
the guarantee is scoped to what the caller files say rather than to what a model may do.

#### Scenario: The name appears in no caller

- **WHEN** `commands/`, `agents/`, `workflows/`, `README.md`, and `.claude-plugin/` are searched
  recursively for `ptp-writing-plans`
- **THEN** no match is found

#### Scenario: Existing planning behavior is unchanged

- **WHEN** `/ptp:plan`'s command text is compared with its text before this capability is applied
- **THEN** the set of skills it explicitly invokes is unchanged, the new skill being present in
  `skills/` but named by no caller
