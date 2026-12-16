# Brainstorm — 0088 prose readability: break at sentences, not lines

## Decision

Reword `skills/ptp-artifact-contract/SKILL.md` §4 rule 3 (lines 141-143) from "blank line between every prose line" to "blank line between sentences": each sentence, or a small group that only makes sense together, ends with a paragraph break, and a sentence is never split at a hard wrap.  Widen §4's opening sentence (lines 131-133) to name `prompt.md` and `openspec/brainstorms/*.md`, and add one verbatim pointer sentence to every writer.

One story, `0088_01`: a pointer shipped before the rewording would point at the wrong rule.

Pointer, verbatim so grep can verify it: `Prose in every markdown artifact this step writes follows skills/ptp-artifact-contract/SKILL.md §4 "Prose readability".`  It lands in `skills/ptp-brainstorming/SKILL.md`, `skills/ptp-writing-plans/SKILL.md`, `skills/ptp-analyze/SKILL.md` and `skills/ptp-prompt-write/SKILL.md`, in the persist step of `commands/brainstorm.md` (step 7), `commands/brainstorm-only.md` (step 6) and `skills/ptp-brainstorm-full/SKILL.md` (Phase A item 5), and in `commands/plan.md` step 3.  `tdd-plugin=superpowers` swaps out the brainstorming and planning skills (`commands/plan.md:8-11`), so the command and Phase A sites carry it there.

`openspec/specs/compact-artifact-contract/spec.md:385-460` states part 3 as "every physical line of prose", so the story carries a `MODIFIED` delta for that requirement and its blank-line scenario.

## Alternatives

- **Strict one-sentence-per-paragraph rule** — rejected: the user's AFTER example keeps a qualifier grouped with its sentence, so a strict rule flags correct text.

- **Linter enforcement in `scripts/`** — rejected: §4 is authoring style, not a linter budget (SKILL.md:150-152); sentence splitting over paths and abbreviations is heuristic.

- **Pointer only via `ptp-skill-contract`** — rejected: `skills/ptp-skill-contract/SKILL.md:26` already names the contract as authority and writers still hard-wrapped; `ptp-analyze`, `ptp-prompt-write` and the commands never load it.

- **HTML comments atop `schemas/ptp-compact/templates/*.md`** — rejected: nothing loads the templates and `openspec/config.yaml:1` names `spec-driven`, so they reach no writer.

- **Pointer in `commands/brainstorm-full.md`** — rejected: a thin front door under a 300-word budget; Phase A item 5 is the persist step.

- **Three stories** — rejected: CLAUDE.md requires a version bump on every change, so a separate bump story would itself need a bump.

## Assumptions

- Version goes `0.22.2` to `0.23.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, plus a README changelog row (minor, like 0.20.0).
- Grouping default: split at every sentence unless the next is a direct qualifier of the one before.
- Rules 1, 2, 4 and the list/code/table exemptions are unchanged; existing and archived files are not reformatted.
- `compact-writers` gains no new requirement; the pointer is a citation, not a writer behavior.
