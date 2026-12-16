## Decision

Add a front door `commands/backlog-continue-and-deploy.md` and an owner skill `skills/ptp-backlog-continue-and-deploy/SKILL.md`, shaped like `commands/archive-and-deploy.md` and `skills/ptp-archive-and-deploy/SKILL.md`.

The skill runs in the outer session.  It first refuses on `master`/`main` and on an unauthenticated `gh`, as `skills/ptp-archive-and-deploy/SKILL.md:47-51` does.

Phase A runs the `ptp-backlog-continue` flow unchanged.  That skill is not edited, so its "never deploy" rule (`skills/ptp-backlog-continue/SKILL.md:697`) still holds.

A gate admits Phase B only when the bare flow settled every prefix, either archived in this run or found absent (`:388-392`).

Phase B runs `ptp-deploy` once through `ptp-run-at-model` at `sonnet.medium`, with start phase `commit` and mode `deploy` (`skills/ptp-archive-and-deploy/SKILL.md:129-148`, `skills/ptp-deploy/SKILL.md:298-304`).

## Alternatives

- Add a deploy token to `/ptp:backlog-continue` — rejected: it would break the hard rule at `:697`, and that command parses only `phase:` (`:121`).

- Chain `/ptp:backlog-continue` into `/ptp:archive-and-deploy` — rejected: the changes are already archived, so its selector resolves to "no active changes" and it stops before deploy (`skills/ptp-archive-and-deploy/SKILL.md:52-53`).

- Wrap the new skill in one `ptp-run-at-model` run — rejected: the archive, fix-pass and deploy runs would sit at level 2 and throw (`skills/ptp-backlog-continue/SKILL.md:51-52`).

## Assumptions

- "ptp continue" means `/ptp:backlog-continue`, and the command takes its argument forms — `commands/backlog-continue.md:3`.

- The issue-text flow, apply mode and every refusal never deploy, and the report says deploy was not reached — only the bare flow archives (`skills/ptp-backlog-continue/SKILL.md:524-529`, `:592-594`).

- The board `done` write is not a gate.  A failed, partial, drifted or `unresolved-commit` write is reported, never reverted, and the deploy still runs — `0098_00_backlog-continue-and-deploy/prompt.md:28`, `:33`, `:34`.

- A run where every prefix was already absent still deploys and says nothing was archived this time — `0098_00_backlog-continue-and-deploy/prompt.md:32`.

- The `done` write is still performed by the `ptp-backlog-continue` flow.  So the performer tables (`skills/ptp-backlog/references/status-transitions.md:31`, `skills/ptp-backlog-write/SKILL.md:242`) need no edit.

- The command gets its own branch-guard paragraph rather than a place in the write-capable list.  Its up-front refusal leaves the continue phase's guard always a no-op, the same reasoning `skills/ptp-branch-guard/SKILL.md:42-59` gives for `merge-to-master`.

- The new requirements are ADDED to the `backlog-continue` capability, with one `plugin-docs` requirement for the README row — `openspec/specs/plugin-docs/spec.md:503` is the precedent.

- The version goes from 0.30.0 to 0.31.0.  The 8 existing `check-prompt-budgets.js` violations stay out of scope.
