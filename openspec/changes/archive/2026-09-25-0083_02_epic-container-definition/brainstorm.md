## Decision

Define the epic container `XXXX_00_<slug>` as vocabulary only.

`ptp-change-selector` names it and makes it "not an active change" for every selector form except an exact bare id.  It also adds `openspec/epics_00/` to the §4 allocation scan.  A consumer that needs planning artifacts refuses a container handed to it by bare id.

`ptp-artifact-contract` lists what a container may hold.  `scripts/ptp-compact-lint.js` skips a container before its contract gate.

Nothing creates a container yet, so the slice is inert.

Files read: `skills/ptp-change-selector/SKILL.md` (§1 lines 18-51, §3 lines 104-153, §4 lines 155-174), `skills/ptp-artifact-contract/SKILL.md`, `scripts/ptp-compact-lint.js` (lines 389-440, 768-789), `openspec/specs/change-selector/spec.md`, `openspec/specs/compactness-linter/spec.md`.

## Alternatives

- Edit every `openspec validate` call site (about 20 files) with its own skip — rejected.  Each site already gets its id from §3 resolution.  One rule at resolution plus one consumer guard covers them, and the four places that list changes outside §3 get a one-line cite.

- Rewrite the existing `epic:all`, `story:` and `epic:XXXX` requirements with MODIFIED blocks — rejected.  Those requirements all say "active changes".  Defining a container as not an active change narrows all of them at once with no copied text.

- Add the container as a row in the artifact ownership table — rejected.  Slice 0083_01 edits that table's row count.  A separate section avoids a clash.

## Assumptions

- The slug is the epic's own kebab description, for example `0083_00_epic-container-remove-prd`.  The id regex at `skills/ptp-change-selector/SKILL.md:25` already admits story `00`.

- A container is story path exactly `00`.  §4b never cuts a `00` child, because a container is never planned.

- Archive handling (`epic:XXXX` or a bare `_00` id counting as matched) belongs to 0083_05.  This slice leaves a named extension point, and until then archive follows the default refusal.

- The `/ptp:status` container row belongs to 0083_06.

- Reading only epic-level files (`brainstorm.md`, `analysis.md`, `prompt.md`) or stage markers is allowed on a container.  So a brainstorm review by bare id still works.
