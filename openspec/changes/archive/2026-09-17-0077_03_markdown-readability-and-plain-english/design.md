# Design — 0077_03 markdown readability and plain English

## Decisions

**Scope of the blank-line rule: prose paragraphs only.**  The new "blank line between every prose
line" part binds prose paragraphs.  It does not bind list items, and that explicitly includes
`tasks.md` checkboxes and their indented continuation lines.  It also does not bind fenced code blocks
or table cells.  This is the same scope the existing short-sentence and two-space parts already carry,
so the rule stays internally consistent.

**One owned location, picked up by reference.**  The rule is stated only in the contract owner
`skills/ptp-artifact-contract/SKILL.md` (§4) and mirrored in the derived spec
`openspec/specs/compact-artifact-contract/spec.md`.  No writer skill is edited.  Writers emit
artifacts "in the shape the compact artifact contract defines" and cite that capability, so they pick
up the extended rule automatically — the same path epic 0074 used when it added the original rule.

## Invariant — the checkbox parser must keep working

The compactness linter parses `tasks.md` checkboxes with `extractCheckboxes` in
`scripts/ptp-compact-lint.js`.  That function ends a checkbox's continuation region at the first blank
line: a blank line inside a checkbox closes it, and following indented lines are then orphaned and not
counted as part of that checkbox.  If the blank-line rule bound list items, a blank line between a
checkbox's continuation lines would break per-checkbox word counting (`TASK_RATIONALE_HEAVY`) and the
checkbox-count budget.  Excluding list items from the blank-line rule keeps this parser correct.  This
is why the exclusion is load-bearing, not a style preference.

## Why no derived surface changes

Requirement (c) — blank lines cost nothing against any budget — states behavior the linter already
exhibits, verified against the actual code:

- `countWords` normalizes line endings, removes fenced code and HTML comments, then counts tokens with
  `split(/\s+/).filter(t => t.length > 0)`.  A blank line yields no non-empty token, so it already
  contributes zero words to every word budget (`proposal.md`, `design.md`, `tasks.md`, summed spec
  deltas).
- There is no line-based or size-based budget anywhere in the linter.  The only non-word budget is the
  `tasks.md` checkbox count (5–15), which counts `- [ ]` lines and ignores blank lines.

So the contract states (c) as an explicit guarantee and future-proofing for a line budget that does
not exist today, and the linter needs no edit.  The rule also stays "authoring style, not a
linter-enforced budget," matching the existing readability posture, so the schema fork is untouched
too.

## Build and test posture

GREEN.  The change edits contract text, a spec delta, two version files, and one README row.  Every
task verifies statically — grep for the added text, `node` checks on the version numbers,
`openspec validate --strict`, and a clean compact-lint run.  No runtime behavior changes, so there is
nothing to exercise beyond those static checks.
