# Design — 0083_02_epic-container-definition

## Decisions

**A container is recognized by its name alone.**  A folder is a container when its id matches the §1 grammar and its story path is exactly `00`.  No marker file is read.  Every reader (the selector, the linter, the backlog loops) applies the same test, so they cannot disagree.  No `XXXX_00_NN_…` folder ever exists, because a container is never planned and so never split by §4b.  So the `<prefix>_00_` prefix and the exact-`00` test pick the same folders.

**"Not an active change" is the single lever.**  The existing selector rules all speak of "active changes".  §3 step 1 builds the candidate list for `epic:all`, `epic:XXXX`, `epic:XXXX story:NN` and `story:NN` with containers removed.  The bare-id branch still matches against the full folder listing.  The consequences follow with no other edit:

- `epic:all` over only containers STOPs with "no active changes".
- `epic:XXXX` over a lone container STOPs with "no changes in epic XXXX".
- `story:00` STOPs with "no active change with story 00".

**Empty-selector defaults drop containers too.**  An empty selector defers to each command's own default, which usually runs `npx -y openspec list`.  That listing does include a container (checked: a folder holding only `prompt.md` shows as "No tasks").  So §3's empty branch states that the default drops containers before ordering, confirming or disambiguating.  The four sites that run that listing get a one-line cite:

- `skills/ptp-full-apply/SKILL.md:54`
- `commands/review-plan.md:66`
- `commands/codex-review-plan.md:50`
- `commands/archive.md:30`

**The consumer guard is scoped by what the step reads.**  `npx -y openspec validate <id> --strict` fails on a container ("Change must have at least one delta", checked in a scratch workspace).  So any step that needs planning artifacts STOPs when a bare id resolves to a container.  That covers validate, plan review, apply, code review, effort, full-apply, and the backlog run and continue flows.  The STOP message names the container and points at `epic:XXXX`.

A step that reads only `prompt.md`, `brainstorm.md`, `analysis.md` or `stages/` markers may run on a container.  So later slices can review an epic brainstorm by bare id with no further selector change.

Every `openspec validate` call site gets its id from §3 or from its own planning run, except `ptp-full-apply`'s explicit id list, which skips §3.  That list gets its own one-line guard.  No other site needs an edit.

**Extension points, not decisions.**  §3 names two consumers whose container handling a later change owns.  Each names its owner id literally, since those slices anchor their edits on it:

- the archive family (0083_05) may count `epic:XXXX` or a bare container id as matched;
- `/ptp:status` (0083_06) may render a container row.

Until those land, archive falls under the guard, because its validate gate would fail.  Status keeps its existing tolerance of missing artifacts.

**Allocation reads three places.**  §4 step 1 adds `openspec/epics_00/` entries, each with its `YYYY-MM-DD-` prefix stripped, like `archive/`.  A missing `epics_00/` adds nothing.  Step 2's `^\d{4}_` test already counts a `_00` folder.

**The linter skips before the contract gate.**  The container test runs on the change directory's base name, for both `--change` and `--path`.  It returns `contract: "container"` and `skipped: true`, with no findings, and exits `0`.  It runs before `--assume-contract` is read, because a container has no artifacts the compact contract could judge.  The text form prints one line saying the change is an epic container and was skipped.  No finding code is added, so the fixed code vocabulary stays unchanged.

**Contract section, not a table row.**  `ptp-artifact-contract` gets a new §6.  The §1 table's row count is edited by 0083_01, so a new row would clash.  A container file keeps the §4 prose rules, and its file name's §1 row where one exists (`prompt.md` has none).  No `.openspec.yaml` is written into a container.

**Backlog loops.**  `skills/ptp-backlog-continue/SKILL.md:318` and `:547` glob `openspec/changes/<prefix>_*`.  Both exclude the container `<prefix>_00_<slug>`, so the bare-flow archive and the apply-flow drive never target a container.

## Risks

A sibling slice that makes a command create a container before 0083_05 lands would leave that container stuck.  Archive refuses it, and the backlog loops skip it.  That is safe, since nothing is lost, and 0083_05 removes the gap.
