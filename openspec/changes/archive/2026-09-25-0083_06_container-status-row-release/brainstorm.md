## Decision

`/ptp:status` takes the status extension point that slice 0083_02 leaves in `ptp-change-selector` §3.  Its selector keeps an epic's container `XXXX_00_<slug>` in the list, and renders it as one "container, not plannable" row instead of the nine-row table.

That row lists the epic-level files present.  It runs no `openspec validate`, no task tally, no stage-record rows and no recommendation ladder, so it gives no archive-readiness verdict.

The README gains an "Epic container" subsection and an updated `/ptp:status` row.  The epic's single release goes from 0.18.0 to 0.19.0, with one changelog row for all six slices.

Inspected: `commands/status.md:10-194`, `openspec/specs/status/spec.md:6-182`, `README.md:156-176,258-263,400-402`, `.claude-plugin/plugin.json:4`, `.claude-plugin/marketplace.json:11`, and the 0083_01 to 0083_05 artifacts.

## Alternatives

- Keep status under the 0083_02 skip, so only a bare container id reaches it — rejected: bare `/ptp:status` would hide every epic's container, and a lone `/ptp:analyze` container would be invisible.

- Render the nine-row table for a container — rejected: validate fails on a container, so the plan row would read "invalid" and Step E would recommend `/ptp:plan` to "fix" it.

- Bump the version in each slice — rejected: the epic ships as one release, and the repo `CLAUDE.md` rule is met once.

## Assumptions

- `story:NN` and `epic:XXXX story:NN` never list a container.  Basis: they name a story, and `00` is not one (0083_02 spec delta).

- An explicit container id that has moved is read from `openspec/epics_00/<YYYY-MM-DD>-<id>/`, like the existing archived-change clause (`commands/status.md:26`).

- A container's `stages/brainstorm.json` is shown as a note only.  Basis: 0083_03 lets brainstorm reviewers review a container brainstorm.

- No script or test asserts the version.  Basis: `grep -rn 0.18.0` hits only the two JSON files and the README changelog.
