# TLDR — 0009_02_archive-and-deploy-command

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a `/ptp:archive-and-deploy` command + a `ptp-archive-and-deploy` orchestration
skill that archives every resolved change (through the existing, unweakened archive gates, in story
order) and then deploys the current feature branch exactly once — but only if every archive succeeded
(an all-or-nothing archive-convergence gate).

## What changes

- A thin `/ptp:archive-and-deploy <selector>` command defers to a new `ptp-archive-and-deploy`
  orchestration skill, mirroring `/ptp:full`'s thin-command-defers-to-skill shape.
- The skill chains two phases with an archive-convergence gate: Phase A archives each resolved change
  in story order through the existing `/ptp:archive` gates (`ptp-run-at-model` at `sonnet.medium` per
  change, interactive confirmations in the outer session); Phase B runs a single `/ptp:deploy` on the
  current branch — but only if **all** archives succeeded. Any archive refusal STOPs before deploy and
  names the blocking change.
- The selector resolves via `ptp-change-selector` (consuming `epic:all`, `epic:XXXX`, bare id,
  `story:NN`); empty defers to archive's existing default (no silent archive-all).
- Branch-guard deploy exemption: operates on the current feature branch, refuses on `master`/`main`,
  does not cut a branch. Never self-approves a PR — a required approval surfaces as needs-human-action
  with `/ptp:deploy-pr-approved`.
- `skills/ptp-change-selector/SKILL.md` §5 registers `archive-and-deploy` as a set-capable consumer.

## Surface area

- **Files:**
  - `commands/archive-and-deploy.md` — created (in apply) — thin command.
  - `skills/ptp-archive-and-deploy/SKILL.md` — created (in apply) — two-phase orchestration skill.
  - `skills/ptp-change-selector/SKILL.md` — modified (in apply) — §5 Role B list adds
    `archive-and-deploy`.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** None
