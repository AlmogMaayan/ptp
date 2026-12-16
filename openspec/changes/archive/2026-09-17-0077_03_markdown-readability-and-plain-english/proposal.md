# Markdown readability and plain English

## Why

Change-folder markdown should be easy to read for anyone, including an inexperienced junior developer.
The contract already asks for short sentences and two-space boundaries, but it does not ask for
blank-line separation between prose lines or for plain, low-level English.  It also leaves implicit
that blank lines cost nothing against a budget.  Stating all three in the contract's single owner
fixes this once for every writer.

## What Changes

- **Extend `## 4. Prose readability`** in the contract owner
  `skills/ptp-artifact-contract/SKILL.md` with three parts: a blank line between every prose line, a
  plain low-level-English authoring style a junior developer can follow unaided, and an explicit
  statement that blank or empty lines never count toward any word, line, or size budget.  The
  blank-line part binds prose paragraphs only, not list items, fenced code, or table cells.
- **Modify the matching requirement** in the `compact-artifact-contract` capability spec (delta) so
  the derived spec stays in step with the owner, keeping its existing scenarios and adding scenarios
  for the three new parts.
- **Version**: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` `0.14.4` →
  `0.14.5`, and add a `0.14.5` changelog row to `README.md`.

No writer skill and no derived surface changes.  Writers already emit artifacts by reference to the
contract owner, and the compactness linter already excludes blank lines from its word count and has no
line budget, so this is a contract-text change only.

## Source

Part of splitting 'add ptp:backlog-add-multiple, ptp:backlog-draft-to-ready, and a markdown
readability/plain-English rule with blank lines excluded from the line budget' into slices
0077_01_backlog-add-multiple, 0077_02_backlog-draft-to-ready,
0077_03_markdown-readability-and-plain-english. This slice has no dependencies.

## Build state

GREEN
