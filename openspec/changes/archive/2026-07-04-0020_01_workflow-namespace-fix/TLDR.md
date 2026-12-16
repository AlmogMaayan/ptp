# TLDR — 0020_01_workflow-namespace-fix

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Update every ptp skill/command that launches a named workflow to use the
harness-qualified name (`ptp:ptp-full-run`, `ptp:ptp-branch-prep`) so the "Workflow not found" error
stops.

## What changes

- All `Workflow({ name: 'ptp-full-run' })` invocations become `Workflow({ name: 'ptp:ptp-full-run' })`.
- The branch guard's `Workflow({ name: 'ptp-branch-prep' })` becomes `ptp:ptp-branch-prep`.
- Inline-prose references to the named form are updated to match; `meta.name` in the `.js` files and the
  workflow filenames are left unchanged.

## Surface area

- **Files:** `skills/ptp-branch-guard/SKILL.md` — modified — qualify `ptp-branch-prep`; `skills/ptp-full-run/SKILL.md` — modified — qualify two `ptp-full-run` calls; `skills/ptp-full/SKILL.md` — modified — qualify one call; `commands/full-run.md` — modified — qualify call + prose; `commands/full.md` — modified — qualify call (code block only); `skills/ptp-workflow-cache-heal/SKILL.md` — modified — qualify prose references.
- **Classes / components:** None.
- **Methods / functions:** None — the only "API" touched is the `name:` argument to the `Workflow()` harness primitive.
- **Models / data:** None.
