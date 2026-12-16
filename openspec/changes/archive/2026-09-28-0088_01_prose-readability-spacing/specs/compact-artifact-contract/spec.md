# compact-artifact-contract spec delta

## MODIFIED Requirements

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
