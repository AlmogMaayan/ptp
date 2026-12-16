# TLDR — 0053_01_no-manual-tasks-authoring

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Ban manual-QA and manual-test checkboxes from generated `tasks.md` at the moment
they are authored, by adding a `tasks-authoring` OpenSpec capability and wiring it into
`commands/plan.md` — the only ptp surface that writes `tasks.md`.

## What changes

- New `tasks-authoring` capability: every `tasks.md` checkbox must be completable by the implementing
  agent unaided.
- A named list of banned shapes — manual QA, manual/exploratory testing, "manually verify", "verify
  by hand", "check in the browser", "have a human confirm", "ask the user to try", and paraphrases.
- Manual intent is never deleted: substitute an automated equivalent (test / script / assertion /
  `openspec validate`), or — only if no automation exists — move it into `proposal.md > Success
  criteria` as a non-checkbox note.
- The mandated final verification task is explicitly bound by the same rule.
- `commands/plan.md` step 3's `tasks.md` bullet and its `## Hard rules` block both carry the ban.
- `/ptp:plan-multiple` and `/ptp:full-plan` inherit it by delegation — neither file is edited.
- The existing manual-only recovery path (`/ptp:backlog-continue`, the apply agent's refusal to check
  unverified boxes) is preserved for legacy changes, as an explicit spec clause.

## Surface area

**Files:**
- `commands/plan.md` — modified — the sole `tasks.md` authoring surface; step-3 bullet plus one new
  Hard rule.
- `openspec/changes/0053_01_no-manual-tasks-authoring/specs/tasks-authoring/spec.md` — added — the new
  capability's delta (5 requirements).
- Deliberately unmodified: `commands/plan-multiple.md`, `commands/full-plan.md`, `commands/apply.md`,
  `skills/ptp-backlog-continue/SKILL.md`, `skills/ptp-backlog/SKILL.md`,
  `skills/ptp-review-loop/SKILL.md`, `README.md`.

**Classes / components:** None — the change is prose in a Markdown command file and a spec delta.

**Methods / functions:** None.

**Models / data:** None — no schema, config key, or persisted record is added or changed.
