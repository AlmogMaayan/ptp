# TLDR — 0014_01_status-step-table

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md / design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Rewrite the read-only `/ptp:status` command so that, per resolved change, it renders a per-step lifecycle status table (analysis, brainstorm, brainstorm review, plan, plan review, apply, apply completed) derived from change-folder artifacts plus the `openspec validate` result, ending with a next-step recommendation — with the two review steps rendered as inferred/not-tracked until sibling slice `0014_02` adds durable markers.

## What changes

- `commands/status.md` is rewritten to derive and render a per-step lifecycle table per resolved change, with a final recommendation row.
- Each non-review step maps to a concrete signal: analysis/brainstorm from file presence; plan from `proposal.md`+`design.md`+`tasks.md` (+`specs/`) present AND `openspec validate --strict` passing; apply / apply-completed from the `tasks.md` checkbox tally.
- The two review steps render as `inferred / not tracked`, tolerating the absence of any durable marker (slice `0014_02_review-completion-markers` will supply it).
- The command preserves `ptp-change-selector` resolution (one table per change in story order for multi-change selectors) and stays strictly read-only.

## Surface area

- **Files:**
  - `commands/status.md` — modified — rewrite the flat per-change report into a per-step derived lifecycle table plus recommendation.
  - `openspec/changes/0014_01_status-step-table/specs/status/spec.md` — added (delta) — NEW `status` capability spec.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
