## ADDED Requirements

### Requirement: The compact artifact contract has exactly one normative owner

PTP SHALL carry the compact artifact contract as a single versioned document at
`skills/ptp-artifact-contract/SKILL.md`, tracked in git and shipped with the plugin. That document
SHALL be the sole normative statement of the contract. Every other surface that restates any part of
it — the project-local OpenSpec schema fork and the compactness linter — SHALL be **derived**: it
SHALL introduce no **compact-contract rule** the owner does not state, SHALL cite the owner, and SHALL
be edited in the same change as the owner. Where a derived surface disagrees with the owner, the owner
SHALL win.

A *compact-contract rule* is a rule about what an artifact owns, what it must not contain, its word
budget, its required shape, the current-state-only policy, or the contract version. Two other classes
of rule are explicitly **not** the owner's and SHALL NOT be copied into it: OpenSpec's own artifact
grammar, which the fork preserves from `spec-driven` and upstream owns; and the linter's operational
protocol — its CLI, exit codes, finding codes and severities, emission order, output shape, and the
heuristics by which it detects a contract rule — which the `compactness-linter` capability owns.

The contract SHALL NOT be placed under `openspec/`, because that directory is gitignored in this
repository and therefore is neither committed, reviewed, nor shipped to a repository that installs the
plugin.

#### Scenario: The owner is tracked and shipped

- **WHEN** `git ls-files skills/ptp-artifact-contract/SKILL.md` is run at the repository root
- **THEN** the file is listed, and no normative statement of the contract exists under `openspec/`

#### Scenario: A derived surface adds no rule of its own

- **WHEN** the schema fork's instructions or the compactness linter's checks are compared against the
  owner document
- **THEN** every compact-contract rule they express is also stated by the owner, and each derived
  surface names the owner as the authority; the OpenSpec grammar the fork preserves and the linter's
  own CLI, codes, severities, ordering, and detection heuristics are not required to appear there

### Requirement: The contract states artifact ownership with soft word budgets

The contract SHALL state an ownership table covering exactly nine artifacts — `brainstorm.md`,
`proposal.md`, `specs/**/spec.md`, `design.md`, `tasks.md`, `effort.md`, `TLDR.md`, `prd.md`, and
`analysis.md` — and SHALL give each row three columns: what the artifact **owns**, what it **must not
contain**, and its **soft word budget**.

A fact SHALL have exactly one owning artifact; another artifact needing that fact SHALL reference the
owner rather than restate it. That rule binds this capability too: the table's nine rows and their
budget values live in the owner document and are NOT restated here, because a second normative copy
would be the duplication this capability exists to remove. The row contents and budgets the owner
carries are those transcribed from this change's `design.md` §2; thereafter the owner document is
their single durable source, and changing any of them amends this capability.

Word budgets SHALL be soft: exceeding one SHALL require an explicit written justification in the
artifact and SHALL never be resolved by truncating information. The contract SHALL state that exact
contracts, security invariants, migrations, concurrency rules, and complex state machines may
legitimately need more space, and that the control is "no duplicate information," not "delete
necessary information."

The contract SHALL also state the two per-item budget rules its derived surfaces enforce, so that
neither originates in a derived surface: a single `tasks.md` checkbox — its indented continuation
lines included and fenced code excluded — SHALL be at most **60 words**, longer ones carrying
rationale that `design.md` or `proposal.md` owns; and the written justification a budget overrun
requires SHALL take the machine-readable form `<!-- budget-exception: <reason> -->`, with a non-empty
`<reason>`, in the over-budget artifact.

The contract SHALL define what a **word** is — an artifact's whitespace-separated tokens after CRLF is
normalized to LF and fenced code blocks and HTML comments are removed — so that no derived surface
supplies that definition. It SHALL also state the **coverage rule**: every `### Requirement:` in a
change's `specs/**/spec.md` SHALL be covered by at least one `tasks.md` checkbox that implements or
verifies it. Any token-overlap or heading-pair procedure a derived surface uses SHALL be a detection
heuristic for these rules and SHALL decide nothing on its own.

#### Scenario: The counting and coverage rules come from the owner

- **WHEN** the compactness linter's word-count procedure or its requirement-coverage check is traced
  back to a stated rule
- **THEN** both resolve to the contract owner's word definition and coverage rule, and the linter's
  tokenization and heading pairs are heuristics for them rather than independent rules

#### Scenario: Every artifact in the table carries all three columns

- **WHEN** the ownership table in the contract is read
- **THEN** it has nine rows, one per named artifact, and each row states what the artifact owns, what
  it must not contain, and its soft word budget

#### Scenario: A budget overrun is justified rather than truncated

- **WHEN** an artifact must exceed its soft budget because it carries an exact contract, a security
  invariant, a migration rule, a concurrency rule, or a complex state machine
- **THEN** the contract permits the overrun with an explicit written justification, and does not
  require information to be deleted to fit the budget

### Requirement: The contract fixes the TLDR, effort, and design shape rules

The contract SHALL state at least the following five shape rules for a change created under it
(the two per-item budget rules above are stated alongside them and are not in addition to the
contract's rule set as a whole):

1. **No TLDR.** `TLDR.md` SHALL NOT be created. Legacy changes that already hold one SHALL keep it;
   nothing SHALL delete it.
2. **One-line effort.** `effort.md` SHALL consist of exactly one line matching
   `^(haiku|sonnet|opus)\.(low|medium|high|xhigh)$`, with no blank second line and no justification
   prose. The model and effort vocabulary SHALL remain exactly the vocabulary the `effort-rubric`
   capability already publishes; this contract SHALL introduce no new model or effort token.
3. **Conditional design.** `design.md` SHALL be created only when the change is cross-cutting,
   introduces a new architectural pattern, adds an external dependency or a significant data-model
   change, carries security, performance, or migration complexity, or holds an ambiguity better
   settled before coding. Otherwise it SHALL be absent, and an empty or stub `design.md` SHALL NOT be
   written in its place.
4. **A short Why.** `proposal.md`'s `## Why` section SHALL be one to three sentences; a longer
   motivation belongs to `brainstorm.md`.
5. **Checks are named in the task line.** Each `tasks.md` checkbox SHALL name its automated check
   inline, in the form `<edit/action>; verify: <automated check>`. This SHALL be a rule about where
   the check is written; the rule that the check must be executable by the implementing agent unaided
   remains the `tasks-authoring` capability's and SHALL NOT be restated or weakened here.

#### Scenario: A three-sentence Why is compliant and a longer one is not

- **WHEN** a compact-contract `proposal.md` opens with a `## Why` of three sentences, and a second
  proposal opens with a `## Why` of two paragraphs
- **THEN** the first satisfies the shape rule and the second does not, its excess belonging to
  `brainstorm.md`

#### Scenario: A checkbox names its own check

- **WHEN** a compact-contract `tasks.md` checkbox reads
  `- [ ] 1.1 Add the parser entry point; verify: node --check src/parse.js exits 0`
- **THEN** it satisfies the shape rule, and whether that check is agent-executable remains
  `tasks-authoring`'s question, not this contract's

#### Scenario: A compliant effort file

- **WHEN** a change created under the compact contract carries an `effort.md` whose whole content is
  the single line `opus.high`
- **THEN** it satisfies the contract's effort rule

#### Scenario: A mechanical change omits design

- **WHEN** a change is mechanical — none of the design triggers fires
- **THEN** the contract requires `design.md` to be absent, and an empty stub file is not an acceptable
  substitute

### Requirement: The contract mandates current-state-only artifacts

The contract SHALL state that every planning artifact describes only the latest intended state:
obsolete text is replaced in place, contradicted or superseded paragraphs are deleted, and
`Amendment`, `Correction`, `Previously`, `Earlier draft`, `Historical record`, `What changed`,
`SUPERSEDED`, and `CORRECTED` sections SHALL NOT be appended merely to preserve history. An artifact
SHALL NOT explain that a field, rule, or number used to be different unless backward compatibility or
migration behavior depends on that fact. Git is the history and `stages/<kind>.json` is the latest
workflow state; neither SHALL be duplicated into an artifact.

A review fix MAY rewrite a whole small section when that is the shortest way to restore one coherent
current truth: "targeted" SHALL constrain scope, not force append-only editing.

The contract SHALL state the **defect rule**: an artifact containing both an obsolete statement and
its correction is defective *even when the latest statement is correct*.

#### Scenario: An appended correction is a defect

- **WHEN** an artifact states a rule, and later in the same artifact states a corrected version of that
  rule alongside the original
- **THEN** the artifact is defective under the contract, even though its latest statement is correct

#### Scenario: A migration-relevant historical fact is permitted

- **WHEN** an artifact records that a field previously held a different value, and a documented
  migration or backward-compatibility behavior depends on that fact
- **THEN** the contract permits the historical statement

### Requirement: The contract is versioned and legacy changes stay interpretable

The compact artifact contract SHALL be versioned by the pair **(OpenSpec schema name, schema `version`
integer)** — initially `ptp-compact` and `1` — and SHALL NOT introduce a separate version file or a
per-change prose artifact for versioning.

A change created under the contract SHALL record it in OpenSpec's own per-change metadata file
`.openspec.yaml` as `schema: ptp-compact`, so an active change can be interpreted under the version it
was created with.

A change directory with no `.openspec.yaml`, or one recording `schema: spec-driven`, SHALL be treated
as a **legacy** change and SHALL be interpreted under the pre-existing PTP contract — `TLDR.md`
present, a multi-line `effort.md` as `effort-rubric` requires, and a mandatory `design.md`. Legacy
changes SHALL NOT be rewritten to the compact contract by this capability.

A **breaking** contract revision SHALL take a new schema **name**; a compatible revision SHALL bump the
schema `version` integer. Because `.openspec.yaml` records only the name, the name SHALL change
whenever an existing change would be misread under the revised rules.

This capability SHALL NOT amend the `effort-rubric` capability. `effort-rubric`'s line-1 /
blank-line / justification output contract SHALL continue to bind every change that is not recorded as
`ptp-compact`, and the one-line rule above SHALL bind only changes that are.

#### Scenario: A change records its creating contract

- **WHEN** a change directory contains `.openspec.yaml` with `schema: ptp-compact`
- **THEN** the change is interpreted under the compact contract at that schema's version

#### Scenario: A change with no metadata is legacy

- **WHEN** a change directory contains no `.openspec.yaml`
- **THEN** it is interpreted under the pre-existing PTP contract, its `TLDR.md`, multi-line
  `effort.md`, and mandatory `design.md` are all valid, and nothing rewrites it

#### Scenario: The effort contradiction is resolved by version, not by amendment

- **WHEN** a legacy change carries an `effort.md` with line 1 `{model}.{effort}`, a blank line, and a
  justification
- **THEN** it remains valid, because `effort-rubric` still binds it and this capability amends nothing
  in `effort-rubric`

### Requirement: A project-local schema fork preserves OpenSpec's contract

PTP SHALL provide a project-local OpenSpec schema named `ptp-compact`, forked from the package's
`spec-driven` schema. Its canonical source SHALL be tracked at `schemas/ptp-compact/` (a `schema.yaml`
plus `templates/proposal.md`, `templates/spec.md`, `templates/design.md`, `templates/tasks.md`), and an
identical copy SHALL be installed at the path OpenSpec resolves project-local schemas from,
`openspec/schemas/ptp-compact/`.

The fork SHALL preserve, unchanged from `spec-driven`:

- the artifact graph — the artifact ids `proposal`, `specs`, `design`, `tasks`, their `generates`
  values, and their `requires` edges;
- the `apply` block, including `tracks: tasks.md`;
- the canonical proposal headings `## Why`, `## What Changes`, `## Capabilities` (with its New and
  Modified capability sub-lists) and `## Impact`, and the capability-to-spec-file mapping they carry;
- the spec-delta grammar — the `## ADDED|MODIFIED|REMOVED|RENAMED Requirements` operation headers,
  `### Requirement:` with SHALL/MUST, and `#### Scenario:` at exactly four hashes with WHEN/THEN
  bullets;
- the `- [ ] N.M` checkbox syntax that apply tracking parses.

The fork SHALL differ from `spec-driven` only in its `name`, `version`, `description`, artifact
`instruction` bodies, and template bodies, and its instructions SHALL carry the compactness and
current-state rules by reference to the contract owner rather than by inventing rules.

#### Scenario: The fork validates and keeps the artifact graph

- **WHEN** `npx -y openspec schema validate ptp-compact` is run at the repository root
- **THEN** it passes, and the fork's artifact ids, `generates` values, `requires` edges, and `apply`
  block are the same as `spec-driven`'s

#### Scenario: The templates keep OpenSpec's required grammar

- **WHEN** the fork's templates are inspected
- **THEN** the proposal template carries `## Why`, `## What Changes`, `## Capabilities` and
  `## Impact`, the spec template carries an operation header, a `### Requirement:` using SHALL, and a
  `#### Scenario:` with `- **WHEN**` and `- **THEN**` bullets, and the tasks template carries
  `- [ ] N.M` checkboxes

### Requirement: Defining the contract changes no writer, reader, or rubric behavior

Introducing the contract, the schema fork, and the linter SHALL change no writer, reader, or rubric
behavior. Listing and resolving the installed fork through OpenSpec's schema-management commands is
the expected consequence of installing it and is not such a change. The
project's `openspec/config.yaml` SHALL continue to name the `spec-driven` schema, so no OpenSpec
command resolves the fork by default; no `.openspec.yaml` SHALL be written into any existing change;
no file under `commands/` SHALL be modified; and no existing skill, agent, workflow, or spec capability
SHALL be modified. Activating the schema and changing what writers emit and readers accept SHALL be
performed by later slices, not by this capability.

#### Scenario: The schema is installed but dormant

- **WHEN** `openspec/schemas/ptp-compact/schema.yaml` exists and `openspec/config.yaml` is read
- **THEN** `openspec/config.yaml` still names `schema: spec-driven`, so every change continues to
  resolve the `spec-driven` schema and the planning instructions and templates any command emits for a
  change not recorded as `ptp-compact` are unchanged. The schema-management commands
  (`openspec schemas`, `openspec schema which|validate`) do list and resolve the installed fork —
  that is what installing it means, and it changes no writer, reader, or rubric behavior

#### Scenario: No command or existing skill is touched

- **WHEN** the change's diff is inspected
- **THEN** it adds only `skills/ptp-artifact-contract/`, `schemas/ptp-compact/`, and
  `scripts/ptp-compact-lint.js`, and modifies no file under `commands/` and no pre-existing skill,
  agent, or workflow
