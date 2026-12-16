# TLDR — 0010_02_config-editor-review-iteration-cap

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Expose `review.maxIterations` in the interactive `/ptp:config` editor at parity
with `codex.mode` — adding a second registry entry, an integer parameter kind with positive-integer
validation, and the merge-write coverage for the `review` path.

## What changes

- `skills/ptp-config/SKILL.md` registry gains a `kind` field (`enum` | `integer`) and a second
  entry: `review.maxIterations` (label "Max review-loop iterations", jsonPath
  `["review","maxIterations"]`, kind integer, default 5).
- The parameter-selection menu now shows (two entries) — the old "single parameter skips the menu"
  case is retired.
- Integer value selection validates a positive integer (`>= 1`), rejects/re-prompts on invalid
  input, and writes a JSON number.
- The safe merge-write covers the `review` path and a non-object `review` parent with the same
  STOP-without-clobber posture as `codex`.
- `commands/config.md` verbiage updated so the thin entry point reflects two parameters.
- `codex.mode` behavior is unchanged.

## Surface area

- **Files:**
  - `skills/ptp-config/SKILL.md` — modified — registry `kind` + new entry, multi-parameter menu,
    integer prompt/validation, merge-write extended to the `review` path, strict/forgiving note.
  - `commands/config.md` — modified — thin-entry-point verbiage (two parameters; enum-only scoped
    to `codex.mode`).
  - `openspec/changes/0010_02_config-editor-review-iteration-cap/specs/config/spec.md` — spec delta.
- **Classes / components:** None (markdown-only plugin).
- **Methods / functions:** None.
- **Models / data:** New layered-config exposure of `review.maxIterations` (key/default/jsonPath
  defined by slice 01).

## Depends on

`0010_01_configurable-review-iteration-cap` — introduces the `review.maxIterations` key and resolver
this slice surfaces in the editor.
