# TLDR — 0001_01_ptp-deploy-ship-step

> Human-facing summary. NOT a source of truth and NOT an implementation input — see
> proposal.md / design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add the terminal "ship it" step to ptp — `/ptp:deploy` (and its
required-approval continuation `/ptp:deploy-pr-approved`), driven by one `ptp-deploy` skill,
the single documented exception to ptp's never-auto-commit/push/merge invariant.

## What changes

- New `ptp-deploy` skill holding the whole ship pipeline: commit → push → PR → merge (squash) →
  delete branch → run deploy CI/CD → bounded autonomous fixes → land on a clean base branch.
- Two thin command wrappers sharing that skill via a start phase: `/ptp:deploy` (`commit`) and
  `/ptp:deploy-pr-approved` (`merge`).
- Approval is **detected** from the PR, never self-approved or `--admin`-bypassed; **no**
  `autoApprove` config key.
- New `deploy` config block (`mergeMethod`/`maxFixRounds`/`workflow`/`inputs`) with safe
  defaults; doc updates to `ptp-branch-guard`, the main `ptp` skill, and the README catalog.
- Plugin version bumped to `0.1.4` in lockstep across `plugin.json` + `marketplace.json`.

## Surface area

- **Files:**
  - `skills/ptp-deploy/SKILL.md` — added — all deploy methodology.
  - `commands/deploy.md` — added — `/ptp:deploy` wrapper (start phase `commit`).
  - `commands/deploy-pr-approved.md` — added — `/ptp:deploy-pr-approved` wrapper (start phase `merge`).
  - `skills/ptp-branch-guard/SKILL.md` — modified — document the ship-from-feature-branch special case.
  - `skills/ptp/SKILL.md` — modified — add the ship step to the flow + exception note.
  - `README.md` — modified — `deploy` config block + Shipping catalog subsection.
  - `.claude-plugin/plugin.json` — modified — version → 0.1.4.
  - `.claude-plugin/marketplace.json` — modified — version → 0.1.4 (lockstep).
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** `deploy` config block (`mergeMethod`, `maxFixRounds`, `workflow`, `inputs`) — added to the merged ptp config contract.
