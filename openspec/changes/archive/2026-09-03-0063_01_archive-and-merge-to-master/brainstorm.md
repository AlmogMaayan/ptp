# Brainstorm: /ptp:archive-and-merge-to-master

## Request

Add a command and skill `ptp:archive-and-merge-to-master` that accepts the same args as
`/ptp:archive`, and after the archive continues into a merge-to-master instead of stopping.

## Context

Two existing chained-flow precedents already cover this shape:

- `/ptp:archive-and-deploy` (`commands/archive-and-deploy.md` + `skills/ptp-archive-and-deploy/SKILL.md`)
  chains `/ptp:archive` (Phase A, per resolved change, in story order) into a single `/ptp:deploy`
  run (Phase B), gated by an archive-convergence gate that admits Phase B only if every resolved
  change archived cleanly.
- `/ptp:merge-to-master` (`commands/merge-to-master.md`) already exists as a thin command that
  invokes the shared `ptp-deploy` skill with start phase `commit` and mode `merge-only` — the
  merge-only dial `ptp-deploy` already supports (`skills/ptp-deploy/SKILL.md`, "Mode dial" /
  "Start-phase routing"). It runs the same `commit → pr → fix → merge → land` pipeline as
  `/ptp:deploy` but skips the `deploy` and `deploy-fix` phases and skips them "by design", not by
  graceful degradation.

So `/ptp:archive-and-merge-to-master`'s Phase B is not new work — it is `/ptp:archive-and-deploy`'s
existing Phase B (`ptp-run-at-model` at `sonnet.medium`, invoking `ptp-deploy`) with the mode dial
switched from `deploy` to `merge-only`, matching `/ptp:merge-to-master`'s own routing row exactly.

## Decision

Create `commands/archive-and-merge-to-master.md` and `skills/ptp-archive-and-merge-to-master/SKILL.md`
as a near-byte-for-byte mirror of `commands/archive-and-deploy.md` /
`skills/ptp-archive-and-deploy/SKILL.md`, with exactly one substantive change: Phase B invokes
`ptp-deploy` with mode `merge-only` (start phase `commit`) instead of mode `deploy`. Everything else —
selector resolution, outer preconditions (HEAD not base branch, `gh` authenticated), Phase A driving
`/ptp:archive` unweakened per resolved change in story order, the archive-convergence gate (all-or-
nothing, STOP before Phase B on the first blocking change), the terminal report shape, and every hard
rule not specific to the deploy-vs-merge-only dial — is reused unchanged from the existing skill's
methodology, restated for the new skill exactly as the existing one restates it (never invented, never
duplicated as a second definition).

## Alternatives considered

- **Add a `mode:` argument to `/ptp:archive-and-deploy` instead of a new command.** Rejected: it would
  change an existing, shipped command's argument contract and blur its name (`…-and-deploy` promising
  a deploy that a `mode:merge-only` argument would then skip). A separate command matches the existing
  precedent of `/ptp:deploy` vs `/ptp:merge-to-master` — same skill, same dial, two thin distinct
  commands each naming its own outcome.
- **Have the new skill delegate to `ptp-archive-and-deploy` with a mode override.** Rejected: the two
  skills need to diverge only in one Phase B call; adding a parameterization surface to
  `ptp-archive-and-deploy` for a single call it doesn't otherwise need would spread the deploy-vs-
  merge-only concern across two skills for no benefit over each skill directly naming its own Phase B
  target, exactly as `ptp-deploy`'s three commands already do via their own start-phase/mode table.
- **Skip Phase A's story-order archive-convergence gate under merge-only.** Rejected: the gate exists
  because a partial archive followed by a shared-spec-tree write (deploy or merge) would ship an
  inconsistent spec state — that risk is identical whether Phase B ends in a deploy action or a plain
  merge, so the gate is reused unweakened.

## Assumptions

- `ptp-deploy`'s "Owned commands" front-matter block gains one line
  (`Owns command: /ptp:archive-and-merge-to-master`'s Phase B does **not** own that command — the new
  command's Phase B merely *invokes* `ptp-deploy`, exactly as `ptp-archive-and-deploy`'s Phase B
  invokes it today without being listed as an owner of `/ptp:deploy`. So `ptp-deploy`'s owned-commands
  list is **not** touched by this change, matching precedent.
- No new configuration key is needed: `ptp-deploy`'s existing `deploy.*` config block (`mergeMethod`,
  `maxFixRounds`, `workflow`, `inputs`) already governs the merge-only pipeline identically to
  `/ptp:merge-to-master`.
- `disable-model-invocation: true` is carried over from `commands/archive-and-deploy.md`'s front
  matter, matching every other archive/deploy-chaining command in this plugin.
