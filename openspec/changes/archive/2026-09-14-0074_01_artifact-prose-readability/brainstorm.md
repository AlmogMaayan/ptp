## Decision

Add a stated prose-readability rule to the compact artifact contract's single owner,
`skills/ptp-artifact-contract/SKILL.md`.  It governs every markdown file a ptp writer creates or
edits under `openspec/changes/<id>/`.  Two rules: write one point per sentence and break run-on
sentences apart; put two spaces after a sentence's terminal punctuation before the next sentence,
inside prose paragraphs.  The owner already hosts the cross-artifact prose policy in §3
(current-state-only), so this joins it as a new sibling section rather than a competing home.

Exact rule text to add (a new `## 4. Prose readability` section, renumbering the current §4 to §5):

- **Short sentences.** State one point per sentence.  Break a long compound or run-on sentence into
  separate short sentences instead of joining clauses with commas, semicolons, or dashes.
- **Two spaces between sentences.** Within a prose paragraph, place two spaces after a sentence's
  terminal punctuation (`.`, `?`, `!`) before the next sentence, so sentence boundaries are visible
  in the raw markdown.  This is authoring style, not a linter-enforced budget: it changes no
  artifact's meaning, ownership, or word budget (double spaces collapse to one at render, and the
  §5 word definition already normalizes whitespace), and no derived surface (the schema fork, the
  compactness linter) enforces or restates it.

## Alternatives

- Put the rule in `ptp-writing-plans` / `ptp-brainstorming` per-skill — rejected: it would duplicate
  the rule across every writer skill; the contract's one-owner rule (`SKILL.md:56`) wants a single
  home each writer already defers to.
- Enforce it in `scripts/ptp-compact-lint.js` — rejected: the user asked for readability of authored
  prose, not a gate; the linter owns budgets and shapes, and a spacing check would false-positive on
  tables, code, and abbreviations.
- Add it only to the schema fork templates — rejected: templates seed structure, not a durable prose
  rule; the owner is the normative home and derived surfaces cite it.

## Assumptions

- Scope is all prose markdown under `openspec/changes/<id>/`, excluding fenced code and table cells,
  since those are not prose sentences — basis: §2/§3 already scope prose rules this way.
- No `design.md` is needed — the only non-obvious choice (exact wording and placement) lives here in
  the decision, and the edit is mechanical; the contract gives mechanical changes no `design.md`.
- A spec delta on `compact-artifact-contract` is warranted, parallel to its existing "current-state-
  only" requirement, keeping the capability spec in step with the owner it describes.
