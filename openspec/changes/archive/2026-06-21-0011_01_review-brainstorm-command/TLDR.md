# TLDR — 0011_01_review-brainstorm-command

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a read-only `/ptp:review-brainstorm` command backed by a new
`ptp-review-brainstorm` skill that audits a change's `brainstorm.md` for quality (between
`/ptp:brainstorm` and `/ptp:plan`) and reports a PASS/WARN/FAIL verdict — the gate one step earlier
than `/ptp:review-plan`, with no `openspec validate` step.

## What changes

- New skill `skills/ptp-review-brainstorm/SKILL.md` owning the brainstorm-review methodology:
  locate the brainstorm, a brainstorm-specific rubric, Critical/High/Medium/Low classification,
  PASS/WARN/FAIL verdict, and report + next-step recommendation (the single source of truth the
  command delegates to).
- New thin, read-only `/ptp:review-brainstorm` command running its review at `opus.high` via
  `ptp-run-at-model`, no branch guard, triggering no other ptp command.
- README documents `/ptp:review-brainstorm` and the `ptp-review-brainstorm` skill.
- Plugin version bumped `0.1.21 → 0.1.22` in both manifests.
- New `review-brainstorm` capability spec delta.

## Surface area

- **Files:**
  - `skills/ptp-review-brainstorm/SKILL.md` — added — owns the brainstorm-review rubric/protocol.
  - `commands/review-brainstorm.md` — added — thin read-only front door delegating to the skill.
  - `README.md` — modified — document the command (Step 1 area + Quick-reference card) and the skill,
    and bump the Step 4 review-family read-only-reviewer count `five` → `six`.
  - `.claude-plugin/plugin.json` — modified — `.version` 0.1.21 → 0.1.22.
  - `.claude-plugin/marketplace.json` — modified — `.plugins[0].version` 0.1.21 → 0.1.22.
  - `openspec/changes/0011_01_review-brainstorm-command/specs/review-brainstorm/spec.md` — added —
    new capability spec delta.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** Plugin version string in both manifests (0.1.21 → 0.1.22).
