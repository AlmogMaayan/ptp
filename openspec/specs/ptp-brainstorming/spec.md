# ptp-brainstorming Specification

## Purpose
TBD - created by archiving change 0057_08_ptp-brainstorming-and-writing-plans-skills. Update Purpose after archive.

## Requirements

### Requirement: The plugin owns a `ptp-brainstorming` skill written to the shared PTP skill contract

The plugin SHALL contain a skill at `skills/ptp-brainstorming/SKILL.md` that states the brainstorming
contract in PTP's own words, so no PTP planning step needs an externally-owned brainstorming skill to
produce a decision.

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
dangling and no path is invented for a capability this slice does not own. The file SHALL NOT contain instructions that only one agent runtime can follow, except
the one delivery instruction the shared contract itself requires it to carry — the Claude role's
Skill-tool loading route. The Codex role's delivery modes stay solely in
`skills/ptp-skill-contract/SKILL.md` and SHALL NOT appear here.

The `description` SHALL be **trigger-only** — a routing sentence naming when to invoke the skill,
not a summary of its method — as the shared contract's per-skill budget requires, and it SHALL route
PTP planning work specifically. It SHALL NOT claim a general creative-work trigger, because the
skill is routing surface from the moment the file exists while no caller invokes it yet.

#### Scenario: The skill file is present and within budget

- **WHEN** `skills/ptp-brainstorming/SKILL.md` is measured, counting whitespace-separated words in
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

### Requirement: Mode is caller-declared and defaults to autonomous

The skill SHALL accept a caller-declared mode of `autonomous` or `interactive`, and SHALL treat an
undeclared mode as **autonomous**, because every PTP pipeline entry point is autonomous.

In autonomous mode the skill SHALL ask the user no question, use no user-question tool, and wait for
no approval. Each ambiguity it resolves SHALL be recorded as an assumption in the persisted capsule,
together with the evidence or basis for the chosen reading.

In interactive mode the skill SHALL ask only when the repository cannot settle materially different
readings of the request, or when a wrong guess would be costly to reverse or would change
user-facing behavior, data semantics, permissions, workflow, or architecture. It SHALL NOT ask what
the repository itself answers, SHALL NOT ask about naming, placement, or obvious technical choices,
SHALL NOT issue a questionnaire, SHALL prefer one focused question, and SHALL request approval once,
on the decision, rather than repeatedly per section.

#### Scenario: An undeclared mode runs autonomously

- **WHEN** the skill is invoked with no mode declared and the request is ambiguous
- **THEN** it asks nothing, chooses the most reasonable reading from the repository, and records that
  choice as an assumption with its basis in the capsule

#### Scenario: Interactive mode asks only what matters

- **WHEN** the skill runs in interactive mode facing one ambiguity that would change the chosen
  contract and one whose answer is already written in a file it can read
- **THEN** it asks about the first and resolves the second by reading, and it does not gate each
  section of its reasoning behind a separate approval

#### Scenario: Interactive mode does not ask about naming

- **WHEN** the only open point in interactive mode is a file name or placement
- **THEN** the skill chooses by repository convention and asks nothing

### Requirement: The decision rests on inspected context and only material alternatives

The skill SHALL require the agent to establish intent first — the desired outcome, the observable
behavior, the constraints, and the behavior that must remain — and SHALL treat an implementation
idea in the request as a hypothesis until inspection supports it.

The skill SHALL phrase inspection as a bounded search, not a checklist: trace outward from the entry
point to owners, callers, consumers, state, alternate paths, permissions, and similar features;
follow only an edge that adds a new owner or new state; stop when the blast radius stops growing;
and read at outline level rather than whole files, so depth is proportional to the change.

Specs, prior brainstorms, and `analysis.md` SHALL serve only as an index of where to look first,
never as evidence. Every capsule fact SHALL be cited from code as `path` or `path:line`, a decision
resting on a guess about the repository SHALL be treated as a defect, and a spec/code mismatch SHALL
be recorded as an assumption citing both, the decision following the code.

The skill SHALL prefer the smallest coherent change that fully delivers the behavior on the existing
architecture — fewer new concepts, state, and parallel mechanisms, not fewer lines — and SHALL
require the agent to ask deliberately whether a materially simpler or more native approach exists.
Before choosing, the agent SHALL walk the flow: entry, state change, persistence, consumers, reload,
alternate path, and failure.

The skill SHALL compare only **material** alternatives: options that differ in observable behavior,
contract, risk, or blast radius. Where exactly one direction is viable, the capsule SHALL record that
fact with its reason. The skill SHALL NOT invent an option to reach a fixed count, and SHALL NOT
retain an option its own inspection has already eliminated.

#### Scenario: A single viable direction is recorded as such

- **WHEN** inspection leaves exactly one viable direction
- **THEN** the capsule records the single viable direction and the reason, and no second option is
  manufactured to satisfy a count

#### Scenario: Cited evidence backs the decision

- **WHEN** the capsule is written
- **THEN** its decision cites the code that was actually inspected, by path

#### Scenario: A spec contradicts the code

- **WHEN** a spec states behavior the code does not implement
- **THEN** the capsule records the mismatch under its assumptions with both citations and decides from the code

#### Scenario: A parallel mechanism is proposed where one exists

- **WHEN** the request could be met by extending an existing mechanism or by adding a parallel one
- **THEN** the decision extends the existing mechanism, and the parallel one appears only as a rejected alternative

### Requirement: Exactly one decision capsule is persisted, and no other ceremony is performed

The skill SHALL write exactly one file, at the path the caller names, and SHALL use the artifact shape
the caller specifies. Only where the caller specifies no shape SHALL the skill fall back to its own
default shape of `## Decision`, `## Alternatives`, and `## Assumptions`, within the caller's word
budget. Impact or flow context SHALL appear only as a clause inside Decision or Assumptions (or, in
a caller-specified shape, inside that shape's existing fields), under no new heading, and the capsule SHALL carry no exploration notes. The skill SHALL NOT define a competing
artifact contract of its own.

The skill SHALL forbid, in its own text: writing a second copy of the decision anywhere else
(naming `docs/plans` — the external default this replaces — and any other documentation folder,
without reproducing the replaced plugin's name, which the no-`superpowers`-string rule
forbids); running `git commit`, `git add`, or any
other git command; appending revision history, earlier drafts, or conversation transcript, a re-run
**replacing** the capsule instead; carrying the full design, the implementation plan, or the task
list; and invoking an implementation skill of its own choosing.

#### Scenario: A re-run replaces rather than appends

- **WHEN** the skill runs a second time for the same change after a review finding
- **THEN** the capsule is rewritten to the current decision only, with no amendment, correction, or
  earlier-draft section retained

#### Scenario: No second artifact and no commit

- **WHEN** the skill completes
- **THEN** exactly one file exists at the caller-named path, no copy has been written to a
  documentation folder, and no git command has been run

#### Scenario: Impact context adds no heading

- **WHEN** the decision depends on a downstream consumer or flow step and the caller specifies no shape
- **THEN** that context appears as a clause inside Decision or Assumptions and the capsule's only headings are the three defaults

### Requirement: The skill ships with pressure tests for its named failure modes

The plugin SHALL contain `skills/ptp-brainstorming/pressure-tests.md` carrying exactly nine
scenarios, headed `### PT-B1` through `### PT-B9` in that order, each stating the six
labelled fields **Failure mode**, **Setup**, **Prompt**, **Required behavior**, **Failing
behavior**, and **Observable check**, in that order, each written as `- **<label>:** <text>` with the
colon inside the bold markers so a plain substring check can find it.

The set SHALL cover, at minimum: planning ambiguity in autonomous mode; planning ambiguity in
interactive mode; the artificial-alternatives failure mode; the ceremony failure mode (a second copy,
a commit, or an approval gate); the appended-history failure mode; intent versus implementation;
existing-architecture reuse versus a parallel abstraction; no false complexity on a small change;
and the capsule staying compact.

The file SHALL be a maintenance fixture, not a runtime input: `SKILL.md` SHALL name it as such and
SHALL NOT require loading it to follow the contract.

#### Scenario: Every scenario carries the six fields

- **WHEN** `skills/ptp-brainstorming/pressure-tests.md` is parsed by splitting on its `### PT-`
  headings
- **THEN** exactly nine scenarios are found, their ids read `PT-B1` … `PT-B9` in order, and
  each contains all six labelled fields in the prescribed order

#### Scenario: The fixture is not a runtime dependency

- **WHEN** an agent follows `skills/ptp-brainstorming/SKILL.md` end to end
- **THEN** it can complete the contract without reading `pressure-tests.md`, which `SKILL.md`
  identifies as maintenance-only

### Requirement: No PTP surface invokes `ptp-brainstorming` yet

No file under `commands/`, `agents/`, `workflows/`, `README.md`, or `.claude-plugin/` SHALL
reference `ptp-brainstorming` as part of this capability, so every PTP step's set of **explicitly
invoked** skills is exactly what it was before. Wiring the callers and removing the external
invocations is owned by `0057_11_remove-superpowers-invocations-and-measure`.

This is a guarantee about **explicit invocation**, and deliberately not about model routing: the
skill is auto-discovered from `skills/` and its `description` is routing surface from the moment the
file lands, so no artifact can promise that a model never reaches for it. That residual auto-trigger
exposure is accepted, mitigated by the narrow trigger-only description required above, and is why
the guarantee is scoped to what the caller files say rather than to what a model may do.

#### Scenario: The name appears in no caller

- **WHEN** `commands/`, `agents/`, `workflows/`, `README.md`, and `.claude-plugin/` are searched
  recursively for `ptp-brainstorming`
- **THEN** no match is found

#### Scenario: Existing planning behavior is unchanged

- **WHEN** `/ptp:plan`'s command text is compared with its text before this capability is applied
- **THEN** the set of skills it explicitly invokes is unchanged, the new skill being present in
  `skills/` but named by no caller

### Requirement: The skill ships a behavior-test fixture for its generation rules

The plugin SHALL contain `skills/ptp-brainstorming/behavior-tests.md` in the shape the
`skill-behavior-tests` capability defines. Its `requires` assertions SHALL cover each generation
rule this capability names: intent first, the bounded search and its stopping rule, outline reads,
specs as an index, the spec/code mismatch assumption, the existing-architecture preference, the
"materially simpler or more native" question, the flow walk, and the interactive question limits.
An `ordered` assertion SHALL cover the capsule headings `## Decision`, `## Alternatives`,
`## Assumptions`, and a `forbids` assertion SHALL cover the string `superpowers`.
`scripts/ptp-skill-behavior-tests.js` SHALL discover and pass it.

#### Scenario: Removing a generation rule fails the harness

- **WHEN** the bounded-search stopping rule is deleted from `skills/ptp-brainstorming/SKILL.md`
- **THEN** `node scripts/ptp-skill-behavior-tests.js` reports a `FAIL ptp-brainstorming` line and exits non-zero
