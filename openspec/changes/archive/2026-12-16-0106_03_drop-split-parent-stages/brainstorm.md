## Decision

When `/ptp:plan-multiple` splits a parent that has a folder, its `stages/` folder is deleted with the parent and is never moved.

The rule covers both split paths.  On a re-cut, `commands/plan-multiple.md:182` moves "every other artifact" and `skills/ptp-change-selector/SKILL.md:226-228` lists only `brainstorm.md` and `analysis.md`.  On a fresh decomposition, `commands/plan-multiple.md:184` moves "any other file" into the first slice, which today includes `stages/`.

So the first slice can inherit the parent's `stages/plan.json` or `stages/code.json`.  `/ptp:status` then shows a review that never ran for that slice (`commands/status.md:109-110`).

Each moving sentence gets an explicit `stages/` exclusion: `plan-multiple.md:182`, `:184`, the hard rule at `:349`, §4b rule 1, and the §4c fresh-split container bullet (`SKILL.md:283-286`).  The `plan-multiple` and `change-selector` specs get the same rule.

## Alternatives

- **Move `stages/brainstorm.json` into the new container beside the moved `brainstorm.md` (fresh path only)** — a container may hold review markers (`skills/ptp-artifact-contract/SKILL.md:183-184`).  Rejected: it needs a per-kind rule, and the re-cut path has no matching home, because its `brainstorm.md` goes to `openspec/brainstorms/` (`plan-multiple.md:182`).  The epic prompt also chose one drop rule for both paths.
- **Change nothing and read "artifact" as OpenSpec artifacts only** — `stages/` is not an OpenSpec artifact (`openspec/specs/stage-records/spec.md:20`).  Rejected: `:184` says "any other file", which plainly includes `stages/`.

## Assumptions

- Dropping a record blocks nothing.  No gate reads `stages/brainstorm.json` or `stages/plan.json`; only `/ptp:status` renders them, and an absent marker renders "inferred / not tracked" (`commands/status.md:183-185`, `skills/ptp-full/SKILL.md:64`).
- The step-6 report does not name the drop, just as it does not name the discarded planning artifacts (`plan-multiple.md:339`).
- Paths that move nothing stay as they are: container mode (`:181`), the folderless re-cut (`:182`), and the opus fallback, whose "the folder stays untouched" (`:217-218`) stays word for word.
- `/ptp:brainstorm-decompose` never modifies its input folder (`commands/brainstorm-decompose.md:45`), so it needs no edit.
- `ptp-full` relays only `brainstorm.md` and `analysis.md` moves (`skills/ptp-full/SKILL.md:142`, `:293`), so it needs no edit.
- The release is 0.44.0, after 0106_01 (0.42.0) and 0106_02 (0.43.0).
