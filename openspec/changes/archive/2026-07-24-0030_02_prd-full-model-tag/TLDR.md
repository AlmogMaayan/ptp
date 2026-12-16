# TLDR — 0030_02_prd-full-model-tag

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Extend the existing per-invocation `model:<model>.<effort>` override token to
`/ptp:prd-full` so every targeted epic's author and review phases run at the chosen model instead of
always `opus.high`.

## What changes

- `/ptp:prd-full` accepts a `model:` override token (e.g. `model:sonnet.medium`), parsed and stripped in
  the outer session before the epic-selector resolution and the branch guard; an invalid token refuses
  before any branch is cut.
- The one resolved target (default `opus.high`) applies uniformly to Phase A (author) and Phase B
  (review) for every epic in a multi-epic selector.
- The grammar stays single-sourced in `ptp-run-at-model`; the command and its skill only reference it.
- `ptp-run-at-model`'s supporting-callers sentence adds `/ptp:prd-full` (joining `/ptp:brainstorm`,
  `/ptp:prd`, and `/ptp:brainstorm-full`).
- Version bump + README version-history row.
- Depends on sibling slice `0030_01` (brainstorm-full) only for the shared supporting-callers sentence
  and version-bump ordering — no code dependency.

## Surface area

- **Files:**
  - `commands/prd-full.md` — modified — add the `model:` parse precondition (epic-selector shape),
    document the overridable default, pass the resolved target to the skill.
  - `skills/ptp-prd-full/SKILL.md` — modified — add a `target` input, run both phases at the resolved
    target for every epic, note it does not re-parse the token.
  - `skills/ptp-run-at-model/SKILL.md` — modified — append `/ptp:prd-full` to the supporting-callers
    sentence (one sentence).
  - `README.md` — modified — new version-history row.
  - `.claude-plugin/plugin.json` — modified — version bump.
  - `.claude-plugin/marketplace.json` — modified — matching version bump.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** None
