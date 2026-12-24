# compact-artifact-contract Specification

## Purpose
TBD - created by archiving change 0057_02_compact-artifact-contract-and-schema. Update Purpose after archive.

## Requirements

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

### Requirement: The contract states the growth rules that make a budget holdable

A word budget is unholdable if the artifact's own rules invite growth, so the contract SHALL state
three rules alongside the table.

1. **`design.md` states decisions and the reasons for them, and is NOT an implementation
   specification.** It SHALL contain no pseudo-code, no statement-by-statement SQL, and no method-body
   narration. Where an exact shape is load-bearing it SHALL give one cited example, never a catalogue.
2. **A writer cites prior established findings and does not restate them.** Restatement SHALL be
   named as the primary growth mechanism.
3. **Verbatim `MODIFIED` replacement text SHALL be excluded from the spec-delta budget**, reproducing
   an existing requirement in full being mandatory and never tradable against a word limit.

#### Scenario: A design that specifies statements rather than decisions

- **WHEN** a `design.md` narrates a method body statement by statement, or enumerates every SQL
  statement a migration will issue
- **THEN** it violates the contract regardless of its word count, the remedy being one cited example
  in place of the catalogue

#### Scenario: A full MODIFIED block does not consume the delta budget

- **WHEN** a change's `MODIFIED` block reproduces a long existing requirement in full, pushing the raw
  delta word count over `artifact.maxSpecDeltaWords`
- **THEN** the change is within budget, that verbatim replacement text being excluded from the count

### Requirement: proposal.md declares the change's build state

The contract SHALL require a `## Build state` section in `proposal.md` carrying exactly one line:
`GREEN`, or `RED — <what breaks> until <change-id>`.

The contract SHALL state that changes are cut small to bound review cost rather than to keep the build
green at every step, so a `RED` declaration SHALL be an ordinary outcome and never a defect. Two rules
SHALL follow it:

1. A `RED` change **SHALL run no tests**. Every `tasks.md` verification in it SHALL be static — a
   grep, a file-absence check, a spec enumeration — and the test run SHALL be deferred to the change
   that restores `GREEN`, because a checkbox its apply agent cannot satisfy stalls the run.
2. A `RED` change and the change that closes it SHALL form a **contiguous group** that is never
   archived or deployed one half at a time, and the `RED` proposal SHALL name its closing change.

#### Scenario: A RED change defers its tests

- **WHEN** a change deletes a service its sibling change will replace, leaving the build broken until
  that sibling lands
- **THEN** its `proposal.md` declares `RED — <what breaks> until <sibling-id>`, its `tasks.md`
  verifications are static, and the test run belongs to the sibling

#### Scenario: A GREEN change is the ordinary case

- **WHEN** a change builds and tests on its own
- **THEN** its `proposal.md` declares `GREEN` and nothing else about its tasks changes

### Requirement: The contract fixes the spec-delta completeness rules

Both rules below SHALL be stated because both fail silently.

1. **An archived `MODIFIED` delta replaces its requirement wholesale**, so every `MODIFIED` block
   SHALL reproduce the complete requirement with every original scenario preserved. A truncated or
   elided block SHALL be understood to drop the omitted text at archive time.
2. **`openspec validate --strict` SHALL NOT be relied on to detect an incomplete removal.** A change
   removing a capability SHALL enumerate its requirements by direct comparison against the current
   `openspec/specs/<capability>/spec.md`, because archiving an earlier change adds requirements to
   that file after the removal was drafted.

#### Scenario: A truncated MODIFIED block loses scenarios

- **WHEN** a `MODIFIED` block reproduces a requirement's prose but elides two of its four scenarios
- **THEN** it violates the contract, archiving it would drop those two scenarios, and validation does
  not catch it

#### Scenario: A removal is enumerated against the current spec

- **WHEN** a change removing a capability was drafted when its spec held 11 requirements, and an
  earlier change archived since has raised that spec to 13
- **THEN** the removal is incomplete until re-enumerated against the current spec file, `--strict`
  having passed throughout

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

### Requirement: The contract states a prose-readability rule for change-folder markdown

The contract SHALL state a prose-readability rule binding every markdown file a ptp writer creates or edits under `openspec/changes/<id>/` — `prompt.md`, `brainstorm.md`, `proposal.md`, `design.md`, `tasks.md`, the spec deltas, and `analysis.md` — and every change-agnostic brainstorm under `openspec/brainstorms/*.md`.

The rule SHALL have four parts:

1. **Short sentences.** Prose SHALL state one point per sentence, and a long compound or run-on sentence SHALL be broken into separate short sentences rather than joining clauses with commas, semicolons, or dashes.
2. **Two spaces between sentences.** Within a prose paragraph, two spaces SHALL follow a sentence's terminal punctuation before the next sentence begins, so sentence boundaries are visible in the raw markdown.
3. **A blank line between sentences.** Each sentence SHALL end with a paragraph break, a blank line before the next sentence, unless the next sentence only makes sense right after it, in which case the two MAY stay in one paragraph. A sentence SHALL NOT be split across physical lines by a hard wrap, so each prose paragraph is one physical line in the raw markdown.
4. **Plain, low-level English.** Prose SHALL be written simply enough that an inexperienced junior developer can follow it unaided, using short common words and concrete phrasing rather than dense or jargon-heavy language.

The contract SHALL state that blank or empty lines never count toward any word, line, or size budget these artifacts are subject to.

This SHALL cover the existing word budgets, whose token count already ignores blank lines, and SHALL future-proof any line-based or size-based budget that may later be added.

The contract SHALL state that this rule is **authoring style, not a linter-enforced budget**: it changes no artifact's meaning, ownership, or word budget, and no derived surface — the schema fork or the compactness linter — SHALL be required to enforce or restate it.

Parts 1, 2, and 3 SHALL apply to prose paragraphs and SHALL NOT bind fenced code blocks or table cells.

Part 3 (the blank-line rule) SHALL additionally NOT bind list items, including `tasks.md` checkboxes and their indented continuation lines, so that the compactness linter's checkbox parser — which ends a checkbox at a blank line — keeps counting checkboxes and per-checkbox words correctly.

#### Scenario: A run-on sentence violates the readability rule

- **WHEN** an artifact under `openspec/changes/<id>/` carries a prose paragraph joining several points into one long compound sentence
- **THEN** it violates the contract's prose-readability rule, the remedy being to break it into separate short sentences

#### Scenario: Single-spaced sentence boundaries violate the readability rule

- **WHEN** a prose paragraph places one space after a sentence's terminal punctuation before the next sentence
- **THEN** it violates the rule's two-space part, which requires two spaces there so the boundary is visible in the raw markdown

#### Scenario: Adjacent prose lines without a blank line between them violate the readability rule

- **WHEN** two consecutive physical lines of prose in a bound markdown file have no blank line between them, including a sentence split by a hard wrap
- **THEN** it violates the rule's blank-line part, the remedy being to keep each sentence on one line and end each paragraph with a blank line

#### Scenario: Unrelated sentences sharing a paragraph violate the readability rule

- **WHEN** a prose paragraph holds two sentences where the second does not depend on the first
- **THEN** it violates the rule's blank-line part, the remedy being a blank line between them

#### Scenario: A direct qualifier may stay with its sentence

- **WHEN** a prose paragraph holds a sentence followed by one that only makes sense right after it
- **THEN** it satisfies the rule's blank-line part without a blank line between the two

#### Scenario: prompt.md and change-agnostic brainstorms are bound

- **WHEN** a ptp writer creates `openspec/changes/<id>/prompt.md` or `openspec/brainstorms/<file>.md`
- **THEN** that file's prose follows all four parts of the rule

#### Scenario: Dense jargon-heavy prose violates the plain-English rule

- **WHEN** a prose paragraph is written in dense, jargon-heavy language an inexperienced junior developer could not follow unaided
- **THEN** it violates the rule's plain-English part, the remedy being to rewrite it in short common words and concrete phrasing

#### Scenario: Blank lines never count toward a budget

- **WHEN** a writer inserts blank lines between sentences for readability in a budgeted artifact
- **THEN** those blank lines count toward no word, line, or size budget the artifact is subject to, and cannot push it over any budget

#### Scenario: The blank-line rule does not bind checkbox continuation lines

- **WHEN** a `tasks.md` checkbox carries indented continuation lines with no blank line between them
- **THEN** it satisfies the readability rule, because part 3 does not bind list items, and the compactness linter's checkbox parser still counts the checkbox and its words correctly

#### Scenario: The rule is not enforced by a derived surface

- **WHEN** the compactness linter runs over a change whose prose obeys or ignores the readability rule
- **THEN** the linter neither passes nor fails the change on that basis, the rule being authoring style rather than a budget or shape the linter gates

### Requirement: The contract defines the epic container's contents

The contract SHALL state what an epic container (`XXXX_00_<slug>`, defined by `ptp-change-selector`) may hold.  It MAY hold `prompt.md`, `brainstorm.md`, `analysis.md`, and, under `stages/`, review markers and the `brainstorm-run` record.  It SHALL NOT hold `proposal.md`, `design.md`, `tasks.md`, `specs/`, `effort.md`, or `.openspec.yaml`.

Each file a container holds SHALL follow the §4 prose rules, and the §1 ownership row of its file name where one exists.

#### Scenario: A container holds only epic-level files

- **WHEN** a ptp writer places files in `openspec/changes/0083_00_x/`
- **THEN** each file is one of `prompt.md`, `brainstorm.md`, `analysis.md`, a review marker under `stages/`, or `stages/brainstorm-run.json`

#### Scenario: Planning artifacts never land in a container

- **WHEN** a planning run would write `proposal.md`, `tasks.md` or a spec delta
- **THEN** it writes into a story folder `XXXX_NN_<desc>` with `NN` of `01` or above, never into the container

### Requirement: The contract bounds a requirement description's length

The contract's shape rules SHALL limit each `ADDED` requirement description to at most 500 characters.

The description is the lines below the `### Requirement:` heading up to its first `####`, not counting blank lines and fenced code.

Extra detail SHALL go into scenarios or a separate requirement.

A `MODIFIED` description over the limit SHALL be no longer than the one it replaces.

The schema fork and `commands/plan.md` SHALL only point to this rule, and no linter check SHALL enforce it.

#### Scenario: A 501-character description is a defect

- **WHEN** a change adds a requirement whose description is 501 characters, not counting blank lines and fenced code
- **THEN** it violates the contract, and `openspec validate <change-id> --strict` fails on OpenSpec 1.14.1 or newer

#### Scenario: A long scenario stays legal

- **WHEN** a requirement's description is 500 characters and one of its scenarios is 900 characters
- **THEN** it satisfies the contract

#### Scenario: A MODIFIED block keeps an over-limit description at its length

- **WHEN** a `MODIFIED` block copies a 617-character description unchanged, and another `MODIFIED` block adds one sentence to it
- **THEN** the first satisfies the contract and the second violates it

#### Scenario: The derived surfaces only point to the rule

- **WHEN** both copies of `ptp-compact/schema.yaml` and `commands/plan.md` are read
- **THEN** each names `skills/ptp-artifact-contract/SKILL.md` §2 for the length rule, none states the number 500, and `scripts/ptp-compact-lint.js` has no length check
