# TLDR — `0024_01_deploy-master-command`

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a `/ptp:deploy-master` command (and `ptp-deploy-master` skill) that
triggers the project's deploy CI/CD action against the current `master` — reusing `/ptp:deploy`'s
trigger machinery — without any commit, push, PR, merge, or branch cleanup.

## What changes

- New command `/ptp:deploy-master`: deploys the current `master` as-is; refuses off `master`, on a
  dirty tree, without `gh`, with no deploy workflow, or with a non-dispatchable workflow.
- New skill `ptp-deploy-master`: holds the methodology; reuses `ptp-deploy` Phase `deploy` / step 7
  (`gh workflow run` + `gh run watch`, honoring `deploy.workflow`/`deploy.inputs`) as the single
  source of truth for the trigger — no commit/push/PR/merge/deploy-fix/land.
- `ptp-branch-guard` doc lists the new command under the `/ptp:master` land-on-master exception.
- README (Shipping section + cheat sheet) documents the new command.
- Plugin version bumped `0.1.34` → `0.1.35`.

## Surface area

- **Files:**
  - `commands/deploy-master.md` — added — the new command (thin: outer preconditions → run-at-model → relay).
  - `skills/ptp-deploy-master/SKILL.md` — added — the new skill methodology.
  - `skills/ptp-branch-guard/SKILL.md` — modified — add the land-on-master exemption note.
  - `README.md` — modified — Shipping section + cheat-sheet entry.
  - `.claude-plugin/plugin.json` — modified — version bump to `0.1.35`.
  - `.claude-plugin/marketplace.json` — modified — version bump to `0.1.35` (kept in sync with `plugin.json`).
  - `openspec/changes/0024_01_deploy-master-command/specs/deploy/spec.md` — added — deploy-capability spec delta.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None (reads existing `deploy.workflow` / `deploy.inputs` config keys only; adds none).
