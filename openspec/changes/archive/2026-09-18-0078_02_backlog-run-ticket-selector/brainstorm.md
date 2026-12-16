# Let `/ptp:backlog-run` accept one ticket selector

## Decision

Reverse `/ptp:backlog-run`'s "no selector" stance.

Add one per-invocation token, `ticket:<value>`, owned by `ptp-backlog-run`.

It selects a single ready entry to run instead of iterating the whole ready set.

`<value>` is either the entry's board node `id` or its exact `title`; a title with whitespace is double-quoted.

The token reuses `ptp-run-at-model`'s detect-then-validate machinery by reference, exactly as `count:` does (`skills/ptp-backlog-run/SKILL.md:77-135`; `openspec/changes/0078_01_rename-rounds-token-to-count/specs/backlog-run/spec.md:25-48`).

## Alternatives

- **Positional bare title-or-id** (like `/ptp:backlog-edit`'s first-word node id, `commands/backlog-edit.md`) — rejected.  A bare positional value could collide with `ptp-change-selector`'s reserved `epic:`/`story:`/`--workspace` prefixes, and a bare title and a bare node id cannot be told apart without guessing.  An explicit `ticket:` prefix removes both ambiguities and follows the repo's token-ownership convention.

- **Two tokens `title:` and `github-id:`** — rejected.  One token with deterministic id-first-then-title resolution is simpler, and node ids and human titles do not practically collide.

- **Let the selector bypass the ready gate** — rejected.  The runner's first act on a taken epic is a write, and it must only ever take a `ready` entry.  A selected ticket that is not in the recomputed ready set refuses.

- **Silently ignore `count:` when a selector is given** — rejected, matching the recorded `fast:on` judgment (`skills/ptp-backlog-run/SKILL.md:164-170`).  A round cap is meaningless for a single selected epic, so `count:` plus `ticket:` refuses rather than misleading the user.

## Assumptions

- Mode is autonomous; no questions asked.

- **"GitHub id" is the board item node `id`.**  Consistent with sibling slice `0078_03` (`openspec/changes/0078_03_backlog-view-title-and-github-id/brainstorm.md`), the read produces only opaque `ProjectV2Item` node ids, never a human issue/PR number.  The selector accepts that same node id.

- **A selected run is one epic then stop.**  Selector mode fixes the effective round cap at 1, so the existing loop-terminal ladder is reused unchanged and no sixth terminal state is added (`0078_01` delta lines 272-333).

- **Depends on `0078_01`.**  This slice's prose references the renamed `count:` token throughout, so it is applied after `0078_01_rename-rounds-token-to-count`.
