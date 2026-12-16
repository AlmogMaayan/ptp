# Prompt

## Understanding

The rule the user wants already exists, but it is weak.

`skills/ptp-artifact-contract/SKILL.md` §4 "Prose readability" (lines 129-155) already calls for a blank line between prose lines.

The wording breaks at *lines*, not *sentences*.  So a hard-wrapped sentence gets split mid-sentence instead of getting a clean paragraph break.

### What this change will do

1. Rewrite §4 rule 3 to break at sentence boundaries (or small tightly-related sentence groups), matching the user's AFTER example, not at wrapped-line boundaries.
2. Make the rule actually enforced.  Right now §4 is unreferenced advice: none of `ptp-brainstorming`, `ptp-writing-plans`, `ptp-analyze`, `ptp-prompt-write`, `commands/brainstorm*.md`, or the `schemas/ptp-compact/templates/*` point to it.  Each of them gets a one-line pointer to §4.
3. Widen the scope.  §4 currently covers only `openspec/changes/<id>/` artifacts.  It misses `prompt.md` and the change-agnostic `openspec/brainstorms/*.md` files written by `/ptp:brainstorm-only`.
4. Do the release housekeeping the project CLAUDE.md requires: bump the plugin and marketplace versions and add a README changelog row.

### Reference examples

The most recently archived brainstorm (`openspec/changes/archive/2026-09-26-0085_05_.../brainstorm.md`) already uses unwrapped lines and blank-line groups.

The BEFORE example the user gave is the dense, hard-wrapped style that the current wording lets through.

## Assumptions

- Only new and edited files reformat going forward — already-written or archived change folders are not reformatted.
- Word budgets (400/800/soft budgets, `artifact.maxProposalWords`) are unaffected, since blank lines already don't count toward them.
- "Sentence or small related group" is the unit, not a strict one-sentence-per-paragraph rule (a qualifier/direct follow-on sentence may stay grouped with the sentence before it).
- Code blocks, tables, and list/checkbox items stay exempt from the sentence-paragraph rule.
- Rules 1, 2, and 4 of §4 (short sentences, two spaces between sentences, plain English) are unchanged.
- No linter enforcement is added — §4 stays "authoring style, not a linter-enforced budget"; only skill/template pointers are added.
- The rule applies only to `.md` artifact files, not to chat output (e.g. `/ptp:prompt` restatements) or to `stages/*.json` / backlog entry bodies.
- Default grouping heuristic: split at every sentence unless the next sentence only makes sense immediately after the previous one.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt conversation on 2026-09-28.
