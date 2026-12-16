# Prompt

## Understanding

Create a new ptp command `/ptp:brainstorm-decompose` plus its owning skill.

**What it will do:**
- Accepts a free-text request or an existing change id describing an oversized change.
- Decomposes it into slices, reusing `plan-multiple`'s existing decompose machinery: beat-1
  `ptp-branch-guard`, beat-2 `opus.high` decompose run, the same slice-list contract.
- For each slice, writes **only** `brainstorm.md` into `openspec/changes/<slice-id>/` — swapping
  `plan-multiple`'s per-slice `/ptp:plan` call for `/ptp:brainstorm` instead. No `proposal.md`,
  `design.md`, `tasks.md`, spec deltas, or `effort.md` are produced.
- Runs fully autonomously, end to end, with no mid-flow clarifying questions — same contract as
  `/ptp:plan-multiple`.
- Fills a gap: `plan-multiple` couples the decompose step with a full `/ptp:plan` per slice, and
  there is no existing way to get "decompose + brainstorm-only".

## Assumptions

- Brainstorms land in per-slice folders (`openspec/changes/<id>/brainstorm.md`), not the shared
  `openspec/brainstorms/` folder.
- All slices share one epic, with ids allocated once up front via `ptp-change-selector` §4 (e.g.
  `0001_01`, `0001_02`, ...) rather than each brainstorm grabbing its own fresh epic.
- Only fresh decomposition is supported — no mode to re-cut an already-planned/proposed change into
  child brainstorms. A request and a monolith id both decompose into a fresh epic's slices.
- If the input is an existing change id/folder, it's read as decompose input only — never modified
  or deleted; brainstorm-only is exploratory, so it does not destroy a plan folder.
- The branch guard still runs at beat 1, since brainstorm.md files are tracked under
  `openspec/changes/`.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-09-08.
