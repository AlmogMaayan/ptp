## ADDED Requirements

### Requirement: The contract states a prose-readability rule for change-folder markdown

The contract SHALL state a prose-readability rule binding every markdown file a ptp writer creates or
edits under `openspec/changes/<id>/` — `brainstorm.md`, `proposal.md`, `design.md`, `tasks.md`, the
spec deltas, `prd.md`, and `analysis.md`. The rule SHALL have two parts:

1. **Short sentences.** Prose SHALL state one point per sentence, and a long compound or run-on
   sentence SHALL be broken into separate short sentences rather than joining clauses with commas,
   semicolons, or dashes.
2. **Two spaces between sentences.** Within a prose paragraph, two spaces SHALL follow a sentence's
   terminal punctuation before the next sentence begins, so sentence boundaries are visible in the
   raw markdown.

The contract SHALL state that this rule is **authoring style, not a linter-enforced budget**: it
changes no artifact's meaning, ownership, or word budget, and no derived surface — the schema fork or
the compactness linter — SHALL be required to enforce or restate it. The rule SHALL apply to prose
paragraphs and SHALL NOT bind fenced code blocks or table cells.

#### Scenario: A run-on sentence violates the readability rule

- **WHEN** an artifact under `openspec/changes/<id>/` carries a prose paragraph joining several
  points into one long compound sentence
- **THEN** it violates the contract's prose-readability rule, the remedy being to break it into
  separate short sentences

#### Scenario: Single-spaced sentence boundaries violate the readability rule

- **WHEN** a prose paragraph places one space after a sentence's terminal punctuation before the next
  sentence
- **THEN** it violates the rule's two-space part, which requires two spaces there so the boundary is
  visible in the raw markdown

#### Scenario: The rule is not enforced by a derived surface

- **WHEN** the compactness linter runs over a change whose prose obeys or ignores the readability rule
- **THEN** the linter neither passes nor fails the change on that basis, the rule being authoring
  style rather than a budget or shape the linter gates
