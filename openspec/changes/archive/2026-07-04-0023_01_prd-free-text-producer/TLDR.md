# TLDR — 0023_01_prd-free-text-producer

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Teach `/ptp:prd` to treat a free-text argument (not a selector, matching no
existing folder) as a description, allocate a fresh epic via the existing `ptp-change-selector` §4
algorithm, and author the PRD into that new change folder — instead of erroring.

## What changes

- `ptp-prd` gains a free-text branch: non-selector + no folder match → allocate `XXXX_01_<desc>` (§4)
  → create the folder → write `prd.md`.
- Detection precedence: folder-match always wins (consume path unchanged); free text is checked before
  the "empty result → nothing-to-do" rule, which is carved to never fire on free text.
- `/ptp:prd` is documented as a limited/hybrid producer in `ptp-change-selector` §4 and §5 (like
  `/ptp:analyze`).
- `commands/prd.md` names the branch from the free-text summary (epic isn't allocated yet) and updates
  its argument-hint; README's Step-0 PRD section describes the new capability.
- No base-grammar resolution change; no consumer behavior changes.

## Surface area

- **Files:**
  - `skills/ptp-prd/SKILL.md` — modified — add free-text branch, carve empty-result rule, relax
    folder-exists assumption.
  - `skills/ptp-change-selector/SKILL.md` — modified — §4/§5 classify `/ptp:prd` as limited producer.
  - `commands/prd.md` — modified — free-text branch naming + abort-precondition carve-out + argument-hint.
  - `README.md` — modified — Step-0 PRD hybrid-producer description.
  - `openspec/changes/0023_01_prd-free-text-producer/specs/prd-authoring/spec.md` — added — free-text
    producer requirements.
  - `openspec/changes/0023_01_prd-free-text-producer/specs/change-selector/spec.md` — added —
    limited-producer role + unchanged-consumer requirements.
- **Classes / components:** None (contract/docs change; the affected "components" are the `ptp-prd` and
  `ptp-change-selector` skill contracts).
- **Methods / functions:** None.
- **Models / data:** None.
