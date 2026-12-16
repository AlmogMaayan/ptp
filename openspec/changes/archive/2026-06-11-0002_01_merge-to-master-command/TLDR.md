# TLDR — 0002_01_merge-to-master-command

> Human-facing summary. NOT a source of truth and NOT an implementation input — see
> proposal.md / design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a `/ptp:merge-to-master` command that runs the `/ptp:deploy` pipeline minus the deploy CI/CD phase — commit → push → PR → merge → return to a clean local master — by adding a documented `merge-only` mode to the shared `ptp-deploy` skill.

## What changes

- New command **`/ptp:merge-to-master`**: `/ptp:deploy` without the `deploy`/`deploy-fix` phases; ends by switching to `master` and `git pull --ff-only`.
- `ptp-deploy` skill gains a documented **`merge-only` mode** dial (orthogonal to its `start phase` dial) that gates off the two deploy phases; `/ptp:deploy` and `/ptp:deploy-pr-approved` are unchanged.
- `/ptp:merge-to-master` added to the `ptp-branch-guard` ship-from-feature-branch exception list.
- `deploy` capability spec + README command list updated.

## Surface area

- **Files:**
  - `commands/merge-to-master.md` — added — thin command file invoking `ptp-deploy` (start `commit`, mode `merge-only`).
  - `skills/ptp-deploy/SKILL.md` — modified — document + gate the `merge-only` mode; extend the routing table.
  - `skills/ptp-branch-guard/SKILL.md` — modified — add the command to the ship exception list.
  - `openspec/specs/deploy/spec.md` — modified (via delta) — two MODIFIED + one ADDED requirement.
  - `README.md` — modified — command list + quick-reference entry.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
