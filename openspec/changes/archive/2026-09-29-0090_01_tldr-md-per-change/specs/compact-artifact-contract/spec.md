## MODIFIED Requirements

### Requirement: The contract states artifact ownership with word budgets in two postures

The contract SHALL state an ownership table covering exactly eight artifacts — `brainstorm.md`,
`proposal.md`, `specs/**/spec.md`, `design.md`, `tasks.md`, `effort.md`, `tldr.md`, and
`analysis.md` — and SHALL give each row four columns: what the artifact **owns**, what it **must not
contain**, its **word budget**, and the **config key** that budget resolves from where one exists.

A fact SHALL have exactly one owning artifact; another artifact needing that fact SHALL reference the
owner rather than restate it. That rule binds this capability too: the table's eight rows and their
budget values live in the owner document and are NOT restated here, because a second normative copy
would be the duplication this capability exists to remove. The row contents and budgets the owner
carries are those transcribed from this change's `design.md` §2; thereafter the owner document is
their single durable source, and changing any of them amends this capability.

Word budgets SHALL carry one of two postures, and the contract SHALL state which posture each row
takes.

A budget carrying a **config key** SHALL be an **acceptance criterion, not guidance**: an artifact
over it SHALL be a defect, and the only two remedies SHALL be removing text and splitting the change.
No written justification and no marker SHALL excuse it. The keyed rows SHALL be `proposal.md`,
`specs/**/spec.md`, `design.md`, and `tasks.md` (the last carrying a checkbox count and a per-checkbox
word limit alongside its own budget).

A budget carrying **no** config key — `brainstorm.md` and `tldr.md` — SHALL remain **soft**: exceeding
it SHALL require an explicit written justification in the artifact and SHALL never be resolved by
truncating information. Under either posture the control SHALL be "no duplicate information and no
claim the change does not need," not "delete necessary information."

The contract SHALL also state the two per-item budget rules its derived surfaces enforce, so that
neither originates in a derived surface: a single `tasks.md` checkbox — its indented continuation
lines included and fenced code excluded — SHALL be at most the configured per-checkbox word limit,
longer ones carrying rationale that `design.md` or `proposal.md` owns; and the written justification a
**soft** budget overrun requires SHALL take the machine-readable form
`<!-- budget-exception: <reason> -->`, with a non-empty `<reason>`, in the over-budget artifact. That
marker SHALL have no effect on a keyed budget.

The contract SHALL state that a planner unable to fit a change inside a keyed budget returns the
`NEEDS SPLIT` terminal state owned by the `ptp-writing-plans` capability and writes no further
artifact text; the terminal state itself SHALL NOT be defined here.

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
- **THEN** it has eight rows, one per named artifact, and each row states what the artifact owns, what
  it must not contain, its word budget, and its config key where one exists

#### Scenario: A soft budget overrun is justified rather than truncated

- **WHEN** `brainstorm.md` must exceed its soft budget because it carries an exact
  contract, a security invariant, a migration rule, a concurrency rule, or a complex state machine
- **THEN** the contract permits the overrun with an explicit written justification, and does not
  require information to be deleted to fit the budget

#### Scenario: A keyed budget admits no justification

- **WHEN** a `design.md` exceeds `artifact.maxDesignWords` and carries a
  `<!-- budget-exception: … -->` marker
- **THEN** it is still a defect, the marker having no effect on a keyed budget, and the remedies are
  removing text or splitting the change

#### Scenario: The spec deltas are budgeted as a sum

- **WHEN** a change carries three spec-delta files whose word counts individually sit under
  `artifact.maxSpecDeltaWords` but whose total exceeds it
- **THEN** the change is over budget, the delta budget being the sum across the change's delta files
  rather than a per-file limit

### Requirement: The contract fixes the TLDR, effort, and design shape rules

The contract SHALL state at least the following five shape rules for a change created under it
(the two per-item budget rules above are stated alongside them and are not in addition to the
contract's rule set as a whole):

1. **A plain-language `tldr.md`.** Every story folder SHALL carry `tldr.md`, owning "explain this
   openspec/change to an idiot". It SHALL be the one sanctioned restatement of `proposal.md` and an
   input to no other artifact. Its name SHALL match without regard to case, so a legacy `TLDR.md`
   counts. An epic container SHALL NOT carry one. A missing `tldr.md` SHALL be an advisory, never a
   defect.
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

#### Scenario: A missing tldr is advisory

- **WHEN** a story folder holds no `tldr.md` in any letter case
- **THEN** the absence is an advisory, and the change is not defective on that account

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

### Requirement: A project-local schema fork preserves OpenSpec's contract

PTP SHALL provide a project-local OpenSpec schema named `ptp-compact`, forked from the package's
`spec-driven` schema. Its canonical source SHALL be tracked at `schemas/ptp-compact/` (a `schema.yaml`
plus `templates/proposal.md`, `templates/spec.md`, `templates/design.md`, `templates/tasks.md`, and
`templates/tldr.md`), and an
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

The one exception SHALL be an added artifact `tldr`, generating `tldr.md`, described exactly as
"explain this openspec/change to an idiot", and requiring only `proposal`. No artifact SHALL require it.

#### Scenario: The fork validates and keeps the artifact graph

- **WHEN** `npx -y openspec schema validate ptp-compact` is run at the repository root
- **THEN** it passes, and the fork's artifact ids, `generates` values, `requires` edges, and `apply`
  block are the same as `spec-driven`'s, apart from the added `tldr` artifact

#### Scenario: The templates keep OpenSpec's required grammar

- **WHEN** the fork's templates are inspected
- **THEN** the proposal template carries `## Why`, `## What Changes`, `## Capabilities` and
  `## Impact`, the spec template carries an operation header, a `### Requirement:` using SHALL, and a
  `#### Scenario:` with `- **WHEN**` and `- **THEN**` bullets, and the tasks template carries
  `- [ ] N.M` checkboxes

#### Scenario: The installed copy matches its source

- **WHEN** `diff -r schemas/ptp-compact openspec/schemas/ptp-compact` is run
- **THEN** it reports no difference
