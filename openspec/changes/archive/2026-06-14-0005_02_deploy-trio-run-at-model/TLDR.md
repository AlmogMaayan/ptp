# TLDR — 0005_02_deploy-trio-run-at-model

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Migrate the deploy trio (`/ptp:deploy`, `/ptp:deploy-pr-approved`,
`/ptp:merge-to-master`) to run at a deterministic `sonnet.medium` via `ptp-run-at-model`, wiring the
human-approval STOP into a `needs-human-action` relay and making `ptp-deploy` fix conflicts inline
(never a nested subagent), then delete the now-unused `ptp-model-effort-check`.

## What changes

- All three deploy-trio commands wrap their work in `ptp-run-at-model` at `sonnet.medium` instead of
  the soft `ptp-model-effort-check` prompt.
- A required-but-unmet PR approval is surfaced as `needs-human-action` with the exact follow-up
  command (`/ptp:deploy-pr-approved`, or re-run `/ptp:merge-to-master`), never lost.
- `ptp-deploy`'s PR-stage and deploy-stage fix loops resolve **inline** when wrapped (no nested
  subagent); `ptp/deploy-fix-*` git branch-cutting is unchanged.
- `skills/ptp-model-effort-check/` is deleted (this is its last consumer); README needs no edit.
- Plugin version bumped (assume `0.1.10`, depends on merge order).

## Surface area

- **Files:**
  - `commands/deploy.md` — modified — step 1 → run-at-model @ sonnet.medium; approval relay.
  - `commands/deploy-pr-approved.md` — modified — wrapped @ sonnet.medium; still-missing-approval relay.
  - `commands/merge-to-master.md` — modified — step 1 → run-at-model @ sonnet.medium; merge-only relay.
  - `skills/ptp-deploy/SKILL.md` — modified — inline-fix degradation (steps 4/8); step-5
    `needs-human-action` payload; new hard rules.
  - `skills/ptp-model-effort-check/SKILL.md` — removed — last consumer migrated.
  - `openspec/changes/0005_02_deploy-trio-run-at-model/specs/deploy/spec.md` — added — 3 MODIFIED + 2
    ADDED requirements.
  - `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — version bump.
  - `README.md` — modified — none in practice (verify no `ptp-model-effort-check` reference exists).
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
