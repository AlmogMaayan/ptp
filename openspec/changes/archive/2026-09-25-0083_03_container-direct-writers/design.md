# Design — 0083_03_container-direct-writers

## Decisions

**One owner for the rules.**  `ptp-change-selector` §4 gets three short rules: container writers, planning from a container, and the epic-level file lookup.  Each writer and reader cites them.  Slice 0083_04 cites the same rules for the orchestrators instead of defining its own.

**Container writers.**  A writer allocates a fresh epic only when it has no existing target.  It then names the folder `XXXX_00_<desc>`, with `<desc>` derived as today, and writes its file there.

- `/ptp:prompt-write` does this when its argument is empty or resolves to nothing.
- `/ptp:brainstorm` and `/ptp:brainstorm-full` do this for free text.  A full id is still kept verbatim.
- `/ptp:analyze` always does this.  It never routes onto an existing change.
- `/ptp:plan` with free text still allocates `XXXX_01_<desc>`, and no container.  So a one-story epic gets a container only when an epic-level file exists.

**At most one container per epic.**  Only fresh allocation creates a container, so none gets a second one that way.  `/ptp:brainstorm` or `/ptp:brainstorm-full` handed a `_00` id that does not exist STOPs when its epic already has another container, and names that container.

**Planning from a container.**  `/ptp:plan` step 1 treats a bare `XXXX_00_<slug>` id as its input, not as its output.  The id must exist, or step 1 STOPs.

- The new story is `XXXX_NN_<slug>`.  `NN` is one above the highest story segment of epic `XXXX` among active and archived folders, so a fresh epic gets `01`.
- The container's `brainstorm.md`, when present, is the decision source.  It is read in place and never copied.
- The container's `prompt.md` and `analysis.md` are request context.  With no container brainstorm, `/ptp:plan` brainstorms inline from them and writes the story's own `brainstorm.md`.
- Nothing is written into the container.

This is a producer path, not a consumer one.  So the 0083_02 consumer guard, which stops steps that need planning artifacts, does not apply.

**Epic-level file lookup.**  A reader looking for a story's `brainstorm.md`, `prompt.md` or `analysis.md` reads the story folder first, then the epic's container.  The story wins, because a story-level file is more specific.  An older epic's files in `_01` are found by the first step, so no migration is needed.

One case changes what the fallback means.  `/ptp:plan` handed a full story id treats a container brainstorm as context only, never as that story's decision.  A `/ptp:plan-multiple` member plans one slice, and the container capsule may describe the whole epic.

**Brainstorm reviewers.**  `ptp-review-brainstorm` *Locating* adds the container step between the change-scoped file and the general fallback.  When several resolved changes locate the same container file, one review pass covers it, reported under the lowest story.  `ptp-review-brainstorm-full` fixes edit the located file, which may be the container's.  The review marker stays in the resolved change's `stages/`.

**Branch guard.**  Nothing in `ptp-branch-guard` changes.

- A container id matches *Branch naming* case 1, so `/ptp:prompt-write` and `/ptp:brainstorm` on the base branch cut a branch whose leaf is `XXXX_00_<desc>`.
- `/ptp:analyze` keeps case 3.
- `/ptp:plan <container-id>` allocates its story id in step 1, before the guard, so the leaf is that story id.

## Handoff to 0083_04

0083_04 makes `/ptp:full`, `/ptp:plan-multiple` and `/ptp:brainstorm-decompose` accept a container id.  They reuse this slice's numbering, lookup and no-write rules by citing §4, and do not edit the `commands/plan.md` sections this slice owns.  A `/ptp:plan-multiple` re-cut must tell a container id apart from a re-cut target.

## Risks

Between this slice and 0083_04, `/ptp:full <container-id>` would write a `brainstorm.md` into the container and hand the container to `/ptp:plan-multiple`, which does not yet know containers.  So for a container, the `/ptp:prompt-write` and `/ptp:analyze` reports recommend only `/ptp:plan <container-id>` or `/ptp:brainstorm <container-id>`.  0083_04 adds `/ptp:full <container-id>` to the `/ptp:prompt-write` recommendation once `/ptp:full` supports it.  The epic ships as one release, so the gap never reaches a user.
