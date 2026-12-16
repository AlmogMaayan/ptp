# TLDR — 0009_01_epic-all-selector

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a named `epic:all` selector to the shared `ptp-change-selector` grammar that
resolves to all active changes across every epic in the canonical `(epic, story)`-ascending-then-legacy
order — the explicit form of the empty-selector "all active changes" default.

## What changes

- §2 grammar table gains an `epic:all` row, classified at higher priority than `epic:XXXX`.
- §2 classification rules gain a rule matching "Equals `epic:all` exactly (case-sensitive) →
  all-active selector" ahead of the generic `epic:` rule; `all` becomes reserved within the `epic:`
  namespace (the bare-id form is unchanged).
- §3 resolution switch gains an `epic:all` case returning the full active list in canonical order,
  STOPping when there are no active changes.
- A note records that `epic:all` is immediately usable by every set-capable consumer (review, apply,
  archive, …) with no per-command change.

## Surface area

- **Files:**
  - `skills/ptp-change-selector/SKILL.md` — modified (in apply) — §2 grammar table, §2 classification
    rules, §3 resolution switch + consumer note.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** None
