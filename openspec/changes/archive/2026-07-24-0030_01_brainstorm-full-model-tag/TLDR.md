# TLDR — 0030_01_brainstorm-full-model-tag

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Extend the existing per-invocation `model:<model>.<effort>` override token to
`/ptp:brainstorm-full` so both its phases run at the chosen model instead of always `opus.high`.

## What changes

- `/ptp:brainstorm-full` accepts a `model:` override token (e.g. `model:fable.high`), parsed and
  stripped in the outer session before change-id allocation and the branch guard; an invalid token
  refuses before any branch is cut.
- Both Phase A (brainstorm) and Phase B (review) run at the one resolved target (default `opus.high`).
- The grammar stays single-sourced in `ptp-run-at-model`; the command and its skill only reference it.
- `ptp-run-at-model`'s supporting-callers sentence adds `/ptp:brainstorm-full`.
- Version bump + README version-history row.
- Sibling slice `0030_02` does the same for `/ptp:prd-full` (not touched here).

## Surface area

- **Files:**
  - `commands/brainstorm-full.md` — modified — add the `model:` parse precondition, document the
    overridable default, pass the resolved target to the skill.
  - `skills/ptp-brainstorm-full/SKILL.md` — modified — add a `target` input, run both phases at the
    resolved target, note it does not re-parse the token.
  - `skills/ptp-run-at-model/SKILL.md` — modified — add `/ptp:brainstorm-full` to the supporting-callers
    sentence (one sentence).
  - `README.md` — modified — new version-history row.
  - `.claude-plugin/plugin.json` — modified — version bump.
  - `.claude-plugin/marketplace.json` — modified — matching version bump.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** None
