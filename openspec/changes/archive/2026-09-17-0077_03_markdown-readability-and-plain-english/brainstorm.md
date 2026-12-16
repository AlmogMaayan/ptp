# Brainstorm — 0077_03 markdown readability and plain English

## Decision

Extend the existing prose-readability rule in its one owned location rather than adding a new rule
surface. The rule lives as `## 4. Prose readability` in the contract owner
`skills/ptp-artifact-contract/SKILL.md` and is mirrored by the requirement "The contract states a
prose-readability rule for change-folder markdown" in the derived spec
`openspec/specs/compact-artifact-contract/spec.md`. Epic 0074 established both surfaces. This slice
adds three parts to that same rule:

1. **Blank line between every prose line.** A ptp writer puts a blank line between every physical
   line of prose in a change-folder markdown file, so each prose line renders as its own paragraph
   and the raw file reads more easily.
2. **Plain, low-level English.** The prose is written simply enough that an inexperienced junior
   developer can follow it unaided — short common words, concrete phrasing, no unexplained jargon.
3. **Blank lines are free of every budget.** Blank or empty lines never count toward any word, line,
   or size budget these artifacts are subject to. This future-proofs a line budget that does not yet
   exist and makes the existing word-budget behavior explicit rather than implicit.

The blank-line rule binds prose paragraphs only. It does not bind list items (including `tasks.md`
checkboxes and their indented continuation lines), fenced code blocks, or table cells — the same
scope the existing short-sentence / two-space rule already carries. Keeping list items out of the
blank-line rule is load-bearing, not cosmetic: the compactness linter's checkbox parser
(`extractCheckboxes` in `scripts/ptp-compact-lint.js`) treats a blank line as the end of a checkbox's
continuation region, so a blank line inside a checkbox would break per-checkbox word counting.

## Why one location is enough

Every ptp writer already emits artifacts "in the shape the compact artifact contract defines" and
cites the `compact-artifact-contract` capability by reference (`commands/plan.md`, the brainstorm and
writing-plans skills). Epic 0074 added the original readability rule to only the owner `SKILL.md` and
its spec delta, touching no writer skill and not the linter, and every writer picked it up. This
slice follows that proven pattern exactly. No writer skill needs an explicit doc edit.

## The linter needs no change

Verified against the actual counting logic in `scripts/ptp-compact-lint.js`:

- Word budgets (`countWords`, line ~255) split on `/\s+/` and drop empty tokens, so a blank line
  contributes zero words already. Inserting blank lines cannot push any artifact over a word budget.
- There is no line-based or size-based budget anywhere in the linter. The only non-word budget is the
  `tasks.md` checkbox count (5–15), which counts `- [ ]` lines and is unaffected by blank prose lines.
- The checkbox parser ends a checkbox at a blank line, which is exactly why the new blank-line rule is
  scoped to exclude list items. With that scope, no blank line is inserted inside a checkbox, so
  per-checkbox word counting (`TASK_RATIONALE_HEAVY`) is unaffected.

So requirement (c) is a contract statement of behavior the linter already exhibits, plus
future-proofing. No derived surface changes.

## Alternatives weighed

- **Add the rules to each writer skill instead of the owner.** Rejected: it would duplicate a
  contract rule across surfaces, which the compact-artifact-contract capability exists to prevent, and
  it contradicts the 0074 precedent. The owner is the single normative source; writers reference it.
- **Make the blank-line rule a linter-enforced check.** Rejected: the existing readability rule is
  explicitly "authoring style, not a linter-enforced budget," and there is no reason to change that
  posture. Enforcement would also require the linter to distinguish prose lines from list items and
  tables, adding heuristic risk for no benefit.
- **Apply the blank-line rule to all lines including checkboxes.** Rejected: it would break the
  linter's checkbox parser (proven above) and make `tasks.md` unreadable as a list.

## Assumptions

- "Blank line between every line of prose" is read at the physical-line level in the raw markdown:
  consecutive prose lines get one blank line between them. It complements, and does not replace, the
  existing within-line two-space-between-sentences rule.
- The new readability rule does not retroactively apply to documents written before it lands, so this
  slice's own artifacts are written in the current ptp style, not the proposed style.
- Versioning follows the 0074 precedent: a patch bump of `plugin.json` and `marketplace.json` (to
  0.14.5) plus one README changelog row, per this repo's CLAUDE.md.
- No `.openspec.yaml` is written (0074 shipped without one and validated); the compact lint is run
  with `--assume-contract=ptp-compact`.
