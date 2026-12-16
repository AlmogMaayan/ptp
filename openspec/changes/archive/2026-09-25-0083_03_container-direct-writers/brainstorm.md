## Decision

A direct writer that allocates a fresh epic names the new folder `XXXX_00_<desc>`, the epic container, and writes its one epic-level file there.  It creates no `_01` story.

That covers `/ptp:prompt-write` (`prompt.md`), `/ptp:analyze` (`analysis.md`, always a fresh container), and `/ptp:brainstorm` and `/ptp:brainstorm-full` (`brainstorm.md`).

A writer handed an existing id keeps writing into that folder.  So a story-level brainstorm stays in its story, and a container id rewrites the container's file.

`/ptp:plan` handed a container id plans that epic's next story.  It allocates no epic, reads the container's files in place, and never writes into the container.

Readers look for an epic-level file in the story folder first, then in the epic container.  So files that older epics keep in `_01` are still found, and nothing is migrated.

`/ptp:brainstorm-only` stays epic-less and unchanged.

Files read: `skills/ptp-prompt-write/SKILL.md`, `skills/ptp-analyze/SKILL.md`, `skills/ptp-brainstorm-full/SKILL.md`, `skills/ptp-review-brainstorm/SKILL.md`, `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-change-selector/SKILL.md` §4-§5, `skills/ptp-branch-guard/SKILL.md` *Branch naming*, `commands/{plan,brainstorm,brainstorm-only,brainstorm-full,analyze,prompt-write}.md`, `skills/ptp-full/SKILL.md` step 0.

## Alternatives

- Keep allocating `XXXX_01_<desc>` and have `/ptp:plan` later move the epic-level file into `_00`.  Rejected.  The file would sit in a story first, which is exactly what the epic removes, and a move step adds a failure mode.

- Allocate both `XXXX_00_<desc>` and an empty `XXXX_01_<desc>` up front.  Rejected.  An empty story folder is not a change, `openspec list` shows it, and apply or archive would trip on it.

- Copy the container's `brainstorm.md` into the new story when `/ptp:plan` runs.  Rejected.  Two copies drift apart, and the epic-level file is meant to live once per epic.

- Leave `/ptp:plan` to slice 0083_04.  Rejected.  Then `/ptp:brainstorm` followed by `/ptp:plan <container-id>` would write a proposal into the container until 0083_04 lands.  `/ptp:plan` is the next step of every direct writer, so it ships with them.

## Assumptions

- `/ptp:prompt-write` given a selector that resolves to an existing story writes into that story, as today.  Only fresh allocation creates a container.

- The new story's desc defaults to the container's slug, and its number is one above the epic's highest story, active or archived.

- `/ptp:plan` handed a full story id whose folder lacks `brainstorm.md` reads the container's files as context only.  It still brainstorms that story and writes the story's own `brainstorm.md`, because the container capsule may describe the whole epic.

- `/ptp:plan-multiple`, `/ptp:brainstorm-decompose` and `/ptp:full` reading a container belong to 0083_04.  Archive belongs to 0083_05, status to 0083_06.
