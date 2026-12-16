# change-selector Specification

## Purpose
TBD - created by archiving change 0009_01_epic-all-selector. Update Purpose after archive.

## Requirements

### Requirement: A change id's story is a path of one or more segments

The id grammar SHALL admit a **story path** of one or more 2-digit zero-padded segments between the
epic and the description, that description containing at least one letter:
`^\d{4}(_\d{2})+_(?=[a-z0-9-]*[a-z])[a-z0-9]+(-[a-z0-9]+)*$`. A single-segment story path
SHALL be the ordinary case and SHALL parse exactly as it does today, so every existing id remains
valid and parses unchanged.

Parsing SHALL be disambiguated by one rule: **the story path is the maximal run of all-digit segments
following the epic, and the remainder is the description.** The description SHALL therefore be required to
contain a letter: without that requirement `0001_03_12` is ambiguous, the regex reading `12` as a
description while the maximal-run parser reads `03_12` as the story path and finds none. Any
pre-existing id whose description is solely digits SHALL be treated as **legacy**, resolvable by exact
bare-id match only. A description whose first word merely begins with digits — `2fa-login`, `10-percent-rollout` —
SHALL be unaffected, segments being split on `_` while description words join on `-`.

**Story order** — the ordering every "ascending by story", "lower story", and "lowest-numbered story"
rule in ptp refers to — SHALL compare story paths segment-wise and numerically. Because every segment
is 2-digit zero-padded and a split replaces its parent, story order SHALL equal plain lexicographic
order of the full ids among coexisting changes.

#### Scenario: A multi-segment id parses unambiguously

- **WHEN** the id `0001_03_01_bulk-load-seam-read` is parsed
- **THEN** it yields epic `0001`, story path `03_01`, and description `bulk-load-seam-read`

#### Scenario: An existing single-segment id is unchanged

- **WHEN** the id `0060_02_three-layer-config-merge` is parsed
- **THEN** it yields epic `0060`, story path `02`, and description `three-layer-config-merge`, exactly
  as before this grammar change

#### Scenario: A digit-leading description is not absorbed

- **WHEN** the id `0001_01_10-percent-rollout` is parsed
- **THEN** the story path is `01` and the description is `10-percent-rollout`, the third segment not
  being an all-digit segment

#### Scenario: Story order matches lexicographic order

- **WHEN** the coexisting ids `0001_04_next`, `0001_03_02_write`, `0001_03_01_read`, and `0001_01_base`
  are ordered by story
- **THEN** the result is `0001_01_base`, `0001_03_01_read`, `0001_03_02_write`, `0001_04_next`,
  identical to sorting the ids lexicographically

### Requirement: A `NEEDS SPLIT` change is replaced by its own children

Where a change returns the `NEEDS SPLIT` terminal state, or `/ptp:plan-multiple` re-cuts it under the
opus re-cut input, its replacement changes SHALL be allocated as
that change's **children** — the parent's story path extended by a fresh 2-digit segment,
`XXXX_<path>_01_<desc>`, `XXXX_<path>_02_<desc>`, … — numbered in dependency order. The same rule
SHALL apply recursively where a child itself needs a split.

No fresh epic SHALL be allocated for a re-cut, and **no sibling change SHALL be renumbered**: the
children inherit the parent's position in story order. Because ids are allocated once before any
concurrent member starts, no running agent's target id SHALL ever change.

Three rules SHALL hold:

1. **The parent is replaced, never kept.** The parent folder SHALL be deleted only after every
   artifact it holds that the children do not re-author has been moved into the **first child** —
   `analysis.md`. `brainstorm.md` SHALL instead be preserved to
   `openspec/brainstorms/<parent-id>-brainstorm.md` and SHALL NOT be written to a child's own
   `brainstorm.md` path, which that child's planning run writes for itself and would overwrite, and
   which in any case describes the parent's whole pre-split scope. Only the regenerable
   planning artifacts and the parent's `stages/` folder SHALL be discarded, and `stages/` SHALL NOT
   be moved anywhere. Parent and children SHALL never coexist.
2. **Dependency references are rewritten at the re-cut.** Every active sibling declaring a dependency
   on the parent id SHALL be repointed at the split's **last** child, a dependency from outside the
   split targeting the chain's completion rather than a mid-chain child unless the re-cut states
   otherwise. Each edit SHALL be reported. A dangling parent reference SHALL be a defect.
3. **Children are numbered by re-scan**, `next child = max(existing child segments under that parent,
   active and archived) + 1`, so a second re-cut of the same parent never reuses a child number.

#### Scenario: A split renumbers no sibling

- **WHEN** `0001_03_bulk-load-seam` returns `NEEDS SPLIT` in an epic that also holds `0001_04` and
  `0001_05`
- **THEN** it is replaced by `0001_03_01_…` and `0001_03_02_…`, and `0001_04` and `0001_05` keep their
  ids

#### Scenario: A sibling's dependency is repointed

- **WHEN** `0001_05_…` declares a dependency on `0001_03_…` and `0001_03_…` is re-cut into two children
- **THEN** `0001_05_…`'s dependency is repointed at `0001_03_02_…`, the last child, and the edit is
  reported

#### Scenario: An opus re-cut keeps the parent brainstorm out of the children

- **WHEN** `/ptp:plan-multiple` re-cuts `0001_03_bulk-load-seam` under the opus re-cut input into two children
- **THEN** no epic is allocated, the children are `0001_03_01_…` and `0001_03_02_…`, the parent's `brainstorm.md` is at `openspec/brainstorms/0001_03_bulk-load-seam-brainstorm.md`, and no child's `brainstorm.md` holds it

#### Scenario: A re-cut parent's stage records are not moved

- **WHEN** `0001_03_bulk-load-seam`, whose folder holds `stages/plan.json`, is re-cut into two children
- **THEN** neither child's folder holds a `stages/` file from the parent, and the parent folder is gone

### Requirement: A `story:` selector resolves a subtree

The `story:NN` and `epic:XXXX story:NN` selectors SHALL resolve to every active change whose story
path **equals or extends** the given path, returned in story order.

For an unsplit story this SHALL be exactly one change, identical to the pre-existing behavior. After a
split it SHALL be the child set, which is the truthful resolution because the parent id no longer
names a change folder. A set-capable consumer SHALL iterate the resolved set; a command requiring
exactly one change SHALL stop, naming the child ids.

#### Scenario: An unsplit story resolves to one change

- **WHEN** `epic:0001 story:04` is resolved and `0001_04_next` exists
- **THEN** it resolves to that single change, unchanged from before

#### Scenario: A split story resolves to its children

- **WHEN** `epic:0001 story:03` is resolved after `0001_03_…` was re-cut
- **THEN** it resolves to `0001_03_01_…` and `0001_03_02_…` in story order

### Requirement: `epic:all` resolves to all active changes in canonical order

The `ptp-change-selector` grammar SHALL recognize a named `epic:all` selector that resolves to all
active changes across every epic. The resolved set SHALL be ordered identically to the empty-selector
"all active changes" default: epic-prefixed ids sorted by `(epic, story)` ascending, with
legacy/unprefixed ids appended after them in listed order. `epic:all` SHALL be classified at higher
priority than the generic `epic:XXXX` form (exact, case-sensitive match) so that it is treated as the
all-active selector and never parsed as an epic number named `all`. The selector SHALL be available
to every set-capable consumer through the shared resolution algorithm with no per-command change.

#### Scenario: epic:all resolves to all active changes in (epic, story) order with legacy appended

- **WHEN** the selector `epic:all` is resolved and `openspec/changes/` contains a mix of
  epic-prefixed changes and legacy/unprefixed changes
- **THEN** resolution returns every active change, with the epic-prefixed ids sorted by
  `(epic, story)` ascending and the legacy/unprefixed ids appended after them in their listed order —
  the same set and ordering the empty-selector "all active changes" default produces

#### Scenario: epic:all is classified ahead of the generic epic:XXXX form

- **WHEN** the argument string `epic:all` is classified by the selector grammar
- **THEN** it is classified as the all-active selector (an exact, case-sensitive match) at higher
  priority than the generic `epic:XXXX` rule, and is NOT parsed as an epic number literally named
  `all`

#### Scenario: epic:all is immediately available to set-capable consumers

- **WHEN** any existing set-capable consumer (for example review, apply, or archive) receives the
  `epic:all` selector
- **THEN** the consumer resolves it through the shared resolution algorithm and operates on all
  active changes, with no per-command change required

### Requirement: `epic:all` STOPs when there are no active changes

When the selector `epic:all` is resolved and there are no active changes, resolution SHALL STOP with
a clear message rather than returning an empty set or proceeding.

#### Scenario: epic:all STOPs when no active changes exist

- **WHEN** the selector `epic:all` is resolved and `openspec/changes/` contains no active changes
- **THEN** resolution STOPs with a clear "no active changes" message and does not return an empty set

### Requirement: `all` is reserved within the `epic:` namespace

The token `all` SHALL be reserved within the `epic:` namespace so that `epic:all` is unambiguously the
all-active selector. `epic:` and `story:` SHALL remain reserved prefixes, and a bare id SHALL NOT
start with `epic:`. The reservation is scoped to the `epic:` namespace only: it SHALL NOT change the
bare-id form, so a legacy folder whose name is literally `all` (matching the legacy bare-id form)
remains resolvable by exact bare-id match — this addition is purely additive and changes no existing
selector form's meaning.

#### Scenario: a legacy folder named `all` remains resolvable as a bare id

- **WHEN** a bare-id selector equal to `all` is classified and a legacy folder literally named `all`
  exists under `openspec/changes/`
- **THEN** it resolves by exact bare-id match to that folder — the `epic:`-namespace reservation of
  `all` does not change the bare-id form

### Requirement: `--workspace <path>` is stripped before selector classification

The `--workspace` token SHALL be removed from a command's argument string **before** the §2
classification rules run, so it can never be classified as a bare id. Both spellings
`--workspace <path>` and `--workspace=<path>` SHALL be accepted, and a path containing spaces MAY be
quoted.

`--workspace` SHALL join `epic:` and `story:` as a **reserved prefix**: a bare id SHALL NOT start with
it. Stripping SHALL occur before the closed typo-normalization list, and that list SHALL NOT be
extended — a misspelling such as `--workspac` SHALL fall through to bare-id handling and its normal
`no change <id>` STOP.

The stripped value SHALL NOT be discarded: it SHALL be supplied as the override of the
workspace-resolution contract, per the `workspace` capability's requirement that a step resolves its
root once at its entry. Stripping removes the token from the **selector's** input only.

This addition SHALL introduce no new selector form: after stripping, the remaining argument SHALL be
classified and resolved exactly as it is today, and a command invoked with no `--workspace` token SHALL
behave identically to its pre-change behavior.

#### Scenario: The token is stripped, then the remainder is classified

- **WHEN** a command receives `--workspace apps/web epic:0008 story:02`
- **THEN** `--workspace apps/web` is removed first, `epic:0008 story:02` is classified as the
  epic-and-story form, and the workspace token is never treated as a bare id

#### Scenario: The equals spelling is accepted

- **WHEN** a command receives `--workspace=apps/web 0008_02_my-change`
- **THEN** the token is stripped in the same way and `0008_02_my-change` resolves as a bare id

#### Scenario: A misspelled token is not normalized

- **WHEN** a command receives `--workspac apps/web`
- **THEN** the closed typo-normalization list does not correct it, the argument falls through to
  bare-id handling, and resolution STOPs with `no change <id>`

#### Scenario: Omitting the token changes nothing

- **WHEN** a command receives an argument carrying no `--workspace` token
- **THEN** classification and resolution are byte-identical to their pre-change behavior

### Requirement: Selector resolution and epic allocation scan the resolved workspace

The §3 resolution algorithm's folder listing and the §4 local scan SHALL be anchored to the
resolved workspace root: resolution SHALL list folder names under
`<resolved workspace root>/openspec/changes/`, and the local scan SHALL scan both that directory and
`<resolved workspace root>/openspec/changes/archive/` with each leading `YYYY-MM-DD-` prefix stripped.
The workspace root SHALL be resolved **once** per command invocation and reused, never re-derived per
resolved change.

The local scan SHALL also scan `<resolved workspace root>/openspec/epics_00/` with each leading `YYYY-MM-DD-` prefix stripped.  A missing `epics_00/` directory adds nothing.  An epic container folder SHALL count toward the epic numbers in use wherever it sits.

Epic counters SHALL be **per-workspace**.  Under `epic-id-generator: github`, with a git remote seeded per §4, one workspace's allocated number SHALL be unique across its branches, worktrees and clones.  Under `self`, the number SHALL come from the local scan alone, so two branches, worktrees or clones of one workspace MAY allocate the same number.  Two workspaces in one repository MAY still allocate the same number.  The branch-naming consequence of that is owned by `ptp-branch-guard` and SHALL NOT be addressed here.

A resolution STOP SHALL name the resolved workspace root: the `no change <id>` STOP and the
`no active changes` STOP SHALL each state which root was scanned, so that a selector aimed at the wrong
workspace is distinguishable from a genuinely missing change.

#### Scenario: Resolution lists only the resolved workspace's changes

- **WHEN** a selector is resolved in a repository holding two workspaces, each with its own
  `openspec/changes/`
- **THEN** only the resolved workspace's folder listing is scanned, and a change existing solely in the
  other workspace does not resolve

#### Scenario: Epic allocation scans one workspace's active and archived folders

- **WHEN** a producer allocates a fresh epic
- **THEN** its local scan covers the resolved workspace's `openspec/changes/` and `openspec/changes/archive/`, and
  an epic number used or claimed only in a different workspace does not prevent its allocation here

#### Scenario: Epic allocation counts an archived epic container

- **WHEN** the highest epic in use appears only as `openspec/epics_00/2026-09-25-0091_00_x`, and no remote claim is higher
- **THEN** the next allocated epic is `0092`

#### Scenario: A failed resolution names the workspace it searched

- **WHEN** a bare id matches no folder in the resolved workspace
- **THEN** the STOP message states both the id and the resolved workspace root that was scanned

### Requirement: Story `00` is the epic container

A change folder whose id matches the §1 id grammar and whose story path is exactly `00` SHALL be the **epic container** of its epic.  Its name SHALL be `XXXX_00_<slug>`, where `<slug>` is the epic's kebab-case description and contains at least one letter.

A container SHALL hold epic-level files only.  It SHALL never be planned, applied, reviewed as code, or validated.  An epic's stories SHALL keep story paths `01` upward.

#### Scenario: A container id parses as story 00

- **WHEN** the id `0083_00_epic-container-remove-prd` is parsed
- **THEN** it yields epic `0083`, story path `00`, and description `epic-container-remove-prd`, and it is classified as that epic's container

#### Scenario: A deeper segment is not a container

- **WHEN** the id `0083_03_01_read-seam` is parsed
- **THEN** its story path is `03_01` and it is not a container

### Requirement: Selectors skip the epic container

An epic container SHALL NOT count as an active change for any selector form other than an exact bare id.  `epic:all`, `epic:XXXX`, `epic:XXXX story:NN` and `story:NN` SHALL resolve as if no container existed.  Every command's empty-selector default SHALL drop containers before it orders, confirms or disambiguates, and SHALL never offer one as a choice.

An exact bare id equal to a container's folder name SHALL still resolve to that container.

The archive family's container handling and the status container row SHALL be extension points owned by later changes.  Until such a change lands, those consumers SHALL follow this requirement unchanged.

#### Scenario: epic:XXXX skips the container

- **WHEN** `epic:0083` is resolved and `0083_00_x`, `0083_01_a` and `0083_02_b` exist
- **THEN** it resolves to `0083_01_a` and `0083_02_b` in story order

#### Scenario: A lone container is not an active change

- **WHEN** `epic:0090` is resolved and the only folder of epic `0090` is `0090_00_x`
- **THEN** resolution STOPs with "no changes in epic 0090"

#### Scenario: epic:all over containers only STOPs

- **WHEN** `epic:all` is resolved and every folder under `openspec/changes/` is a container
- **THEN** resolution STOPs with the "no active changes" message

#### Scenario: A bare container id resolves

- **WHEN** the bare id `0083_00_x` is resolved and that folder exists
- **THEN** it resolves to `0083_00_x`

#### Scenario: Empty-selector disambiguation omits the container

- **WHEN** a command outside the archive family lists active changes for its empty-selector default and one of them is a container
- **THEN** the container is dropped from that list and is never offered as a choice

### Requirement: A consumer that needs planning artifacts refuses a container

A per-change step that needs planning artifacts SHALL STOP when a bare id resolves to an epic container.  That covers `openspec validate`, plan review, apply, code review, effort, full-apply, and the backlog run and continue flows.  The STOP SHALL name the container and point at `epic:XXXX` for the epic's stories.

A step that reads only `prompt.md`, `brainstorm.md`, `analysis.md` or `stages/` markers MAY run on a container.

#### Scenario: Apply refuses a container

- **WHEN** `/ptp:apply 0083_00_x` is run
- **THEN** it STOPs, naming `0083_00_x` as an epic container and suggesting `epic:0083`, and runs no `openspec validate`

#### Scenario: The backlog loops skip a container

- **WHEN** the backlog continue flow walks the change folders of epic `0083` and `0083_00_x` exists
- **THEN** `0083_00_x` is not archived or applied by that walk

### Requirement: A fresh epic-level writer creates the epic container

When `/ptp:prompt-write`, `/ptp:analyze`, `/ptp:brainstorm` or `/ptp:brainstorm-full` allocates a fresh epic per §4, it SHALL name the new folder `XXXX_00_<desc>` and write its epic-level file there.  It SHALL NOT create a story folder.

`/ptp:prompt-write`, `/ptp:brainstorm` or `/ptp:brainstorm-full` handed an existing change id, an epic container included, SHALL write into that folder.  `/ptp:brainstorm` or `/ptp:brainstorm-full` handed a `_00` id that does not exist SHALL STOP when its epic already has another container, and SHALL name that container.

`/ptp:plan` given free text SHALL still allocate `XXXX_01_<desc>` and SHALL create no container.

#### Scenario: A fresh brainstorm lands in the container

- **WHEN** `/ptp:brainstorm "add export"` runs, no id is given, and epic `0091` is allocated
- **THEN** it writes `openspec/changes/0091_00_add-export/brainstorm.md` and creates no `0091_01_*` folder

#### Scenario: A story brainstorm stays in its story

- **WHEN** `/ptp:brainstorm 0091_02_read-seam` runs and that folder exists
- **THEN** it writes `openspec/changes/0091_02_read-seam/brainstorm.md` and does not touch `0091_00_*`

#### Scenario: A plain plan creates no container

- **WHEN** `/ptp:plan "add export"` runs with no id and no brainstorm exists
- **THEN** it allocates `XXXX_01_add-export` and no `XXXX_00_*` folder is created

### Requirement: A planner handed a container id plans the epic's next story

`/ptp:plan` given a bare container id SHALL allocate no epic.  It SHALL name its change `XXXX_NN_<slug>`, where `<slug>` is the container's slug and `NN` is one above the highest story segment of epic `XXXX` among active and archived folders.  A container id that names no folder SHALL STOP.

It SHALL use the container's `brainstorm.md`, when present, as the decision source, read in place.  It SHALL read the container's `prompt.md` and `analysis.md` as request context.  It SHALL NOT copy any of them and SHALL write nothing into the container.

#### Scenario: The first story of a fresh epic

- **WHEN** `/ptp:plan 0091_00_add-export` runs and epic `0091` has no story folder, active or archived
- **THEN** it plans `0091_01_add-export` from `0091_00_add-export/brainstorm.md`, and `0091_01_add-export` holds no copy of that file

#### Scenario: A later story continues the numbering

- **WHEN** `/ptp:plan 0091_00_add-export` runs and `0091_01_*` is archived
- **THEN** it plans `0091_02_add-export`

### Requirement: Epic-level files are looked up in the story first, then the container

A reader looking for a story's `brainstorm.md`, `prompt.md` or `analysis.md` SHALL read the story folder's file first.  When that file is absent it SHALL read the epic container's file of the same name.  Existing epics that keep these files in a story folder SHALL need no migration.

`/ptp:plan` given a full story id SHALL treat a container `brainstorm.md` found this way as context only.  It SHALL still write that story's own `brainstorm.md`.

#### Scenario: An older epic's story file is still found

- **WHEN** a reader looks up `brainstorm.md` for `0060_01_x`, which holds one, and epic `0060` has no container
- **THEN** it reads `0060_01_x/brainstorm.md`

#### Scenario: A story without its own file falls back to the container

- **WHEN** a reader looks up `brainstorm.md` for `0091_01_add-export`, which has none, and `0091_00_add-export/brainstorm.md` exists
- **THEN** it reads the container's `brainstorm.md`

### Requirement: A decomposer handed an epic container plans its slices into that epic

When `/ptp:plan-multiple` or `/ptp:brainstorm-decompose` is given a bare epic container id, it SHALL allocate no epic.  It SHALL number its slices consecutively from the epic's next story number, per §4c.

It SHALL read the container's files in place.  It SHALL NOT write, move or delete the container.

On fallback, `/ptp:plan-multiple` SHALL hand the container id to `/ptp:plan`.  `/ptp:brainstorm-decompose` SHALL hand `/ptp:brainstorm` a fresh story id, never the container id.

#### Scenario: A fresh container is split into its first stories

- **WHEN** `/ptp:plan-multiple 0091_00_add-export` splits into two slices and epic `0091` has no story folder
- **THEN** the slices are `0091_01_*` and `0091_02_*`, and `0091_00_add-export` is unchanged

### Requirement: A fresh decomposition that splits gives its epic a container

On the split path, a fresh decomposition SHALL create its new epic's container `XXXX_00_<desc>` before any member starts.

`/ptp:plan-multiple` SHALL move the input folder's `prompt.md`, `brainstorm.md` and `analysis.md` into it.  When no `brainstorm.md` was moved, it SHALL write its decompose capsule there.  `/ptp:brainstorm-decompose` SHALL write its capsule there and copy nothing from its input.

When `/ptp:plan-multiple` deletes the input folder, that folder's `stages/` SHALL be deleted with it and SHALL NOT be moved into the container or into any slice.

The capsule SHALL carry no slice list.  No member SHALL write into the container.  A fallback SHALL create no container.

#### Scenario: A monolith's epic-level files move into the new container

- **WHEN** `/ptp:plan-multiple 0090_01_big` splits in fresh mode under new epic `0092`, and `0090_01_big` holds `prompt.md` and `brainstorm.md`
- **THEN** both files move into `0092_00_big/`, not into a slice

#### Scenario: A monolith's stage records are dropped, not moved

- **WHEN** `/ptp:plan-multiple 0090_01_big` splits in fresh mode under new epic `0092`, and `0090_01_big` holds `brainstorm.md` and `stages/brainstorm.json`
- **THEN** `brainstorm.md` moves into `0092_00_big/`, and neither `0092_00_big/` nor any slice holds the parent's `stages/brainstorm.json`

### Requirement: A re-cut never touches the epic container

A `NEEDS SPLIT` re-cut SHALL NOT create, write, move or delete its epic's container.

#### Scenario: Re-cutting a story leaves the container alone

- **WHEN** `/ptp:plan-multiple 0091_02_x` re-cuts a story and `0091_00_add-export` exists
- **THEN** `0091_00_add-export` holds the same files afterward

### Requirement: The archive family resolves epic containers for its closing step

The archive family is `/ptp:archive`, `/ptp:archive-force`, `/ptp:archive-and-deploy` and `/ptp:archive-and-merge-to-master`.  For the archive family only, selector resolution SHALL yield two things: the active stories to archive, which never include a container, and the epics the selector covers for the closing step.

- `epic:XXXX` SHALL cover epic `XXXX`.  It SHALL STOP with "no changes in epic XXXX" only when that epic has neither an active story nor a container.

- A bare container id SHALL resolve exactly as `epic:XXXX` for its epic.  It SHALL NOT reach the planning-artifact consumer guard, and no archive gate SHALL validate the container.

- `epic:all` SHALL cover every epic that has a container.  It SHALL STOP with "no active changes" only when there is neither an active story nor a container.

- `story:NN` and `epic:XXXX story:NN` SHALL cover no epic beyond those of the stories they resolve.

- An empty selector SHALL resolve exactly as `epic:all` for every archive-family command: the same stories, the same covered epics and the same STOP.  No archive-family command SHALL ask which change to archive or ask to confirm the resolved scope.

Every other selector consumer, except `/ptp:status`, SHALL keep skipping containers.

#### Scenario: epic:XXXX over a lone container is matched

- **WHEN** `/ptp:archive epic:0090` runs and the only folder of epic `0090` is `0090_00_x`
- **THEN** resolution does not STOP, no story is archived, and epic `0090` is a closing-step candidate

#### Scenario: epic:XXXX with neither stories nor a container still STOPs

- **WHEN** `/ptp:archive epic:0091` runs and no folder of epic `0091` exists under `openspec/changes/`
- **THEN** resolution STOPs with "no changes in epic 0091"

#### Scenario: A bare container id archives the epic's stories

- **WHEN** `/ptp:archive 0083_00_x` runs and `0083_01_a` is active
- **THEN** `0083_01_a` goes through the archive gates, and no `openspec validate` runs on `0083_00_x`

#### Scenario: epic:all reaches an unplanned analysis container

- **WHEN** `/ptp:archive epic:all` runs and `0092_00_y` holds only `analysis.md`
- **THEN** epic `0092` is a closing-step candidate

#### Scenario: story:NN closes only the epic it touches

- **WHEN** `/ptp:archive epic:0083 story:02` runs and a lone container `0090_00_x` also exists
- **THEN** epic `0090` is not a closing-step candidate

#### Scenario: An empty selector resolves as epic:all and asks nothing

- **WHEN** `/ptp:archive` runs with no argument, and `0083_01_a`, `0085_01_c` and a lone container `0090_00_x` exist
- **THEN** it resolves `0083_01_a` then `0085_01_c` as the stories to archive, epic `0090` is a closing-step candidate, and no question is asked

#### Scenario: An empty selector with nothing to archive STOPs

- **WHEN** `/ptp:archive-and-merge-to-master` runs with no argument and `openspec/changes/` holds neither an active story nor a container
- **THEN** resolution STOPs with "no active changes"

### Requirement: The status command lists epic containers

For `/ptp:status` only, selector resolution SHALL keep epic containers that the selector covers.

- The empty selector and `epic:all` SHALL cover every epic's container.  They SHALL STOP with "no active changes" only when there is neither an active story nor a container.

- `epic:XXXX` SHALL cover epic `XXXX`'s container.  It SHALL STOP with "no changes in epic XXXX" only when that epic has neither an active story nor a container.

- `story:NN` and `epic:XXXX story:NN` SHALL never resolve to a container.

- An exact bare container id SHALL resolve to that container, and SHALL NOT STOP when no active folder has that name, so that `/ptp:status` can look in `openspec/epics_00/`.  It SHALL NOT reach the planning-artifact consumer guard.

A container SHALL order as story `00`, before its epic's stories.  Every other selector consumer outside the archive family SHALL keep skipping containers.

#### Scenario: epic:XXXX over a lone container renders it

- **WHEN** `/ptp:status epic:0090` runs and the only folder of epic `0090` is `0090_00_x`
- **THEN** resolution does not STOP and yields `0090_00_x`

#### Scenario: Bare status lists containers

- **WHEN** `/ptp:status` runs with no argument and `0092_00_y` is the only folder
- **THEN** resolution yields `0092_00_y` and does not STOP

#### Scenario: story:00 still names no change

- **WHEN** `/ptp:status story:00` runs and `0083_00_x` exists
- **THEN** resolution STOPs with "no active change with story 00"

### Requirement: Epic allocation claims its number on the git remote

Every §4 producer SHALL allocate a fresh epic by running `node scripts/ptp-allocate-epic.js --workspace <resolved workspace root>`, under either `epic-id-generator` value.  The script resolves the key itself.  Its read, claim, remote and seed behavior is owned by the `epic-allocation` capability.

§4 SHALL own the validity of the top-level `epic-id-generator` key: values `self` and `github`, matched exactly, default `self`.  Under `self` the script SHALL allocate from the local scan and SHALL touch no git remote.  Under `github` it SHALL claim the number on the git remote.

On exit 0 the producer SHALL take stdout's one `NNNN` line as `epic_str`.  A stderr notice on exit 0 means the no-remote local-scan fallback, which only `github` can produce, and the producer's report SHALL carry it.  On exit 1 (a STOP) or exit 2 (a usage error) the producer SHALL relay stderr verbatim and SHALL write nothing.

Under `github`, the claim push SHALL be the one push ptp makes outside `ptp-deploy`.  It SHALL write a commit over the empty tree to a non-branch ref and SHALL move no branch.  `skills/ptp-deploy/SKILL.md` SHALL name it beside its own exception, and `/ptp:backlog-run`'s never-push statements SHALL except it, each only under `github`.

A path that allocates no epic SHALL claim nothing: a §4b re-cut, a §4c container input, and a preserved full story id.

§4 SHALL document a one-time `--seed` run from the clone that holds the workspace's `openspec/` history, as a `github`-only step that the script refuses under `self`.

#### Scenario: A second clone gets a fresh number

- **WHEN** `epic-id-generator` is `github`, clone A allocates `0093`, and clone B of the same workspace, whose local scan stops at `0092`, allocates next
- **THEN** clone B gets `0094`

#### Scenario: A remote failure stops before any write

- **WHEN** `epic-id-generator` is `github` and the script exits 1 because the remote refuses the push
- **THEN** the producer relays the script's stderr verbatim and creates no folder

#### Scenario: No remote falls back to the local scan

- **WHEN** `epic-id-generator` is `github`, the repository has no git remote, and the script exits 0 with a stderr notice
- **THEN** the producer uses the printed number, and its report carries the script's stderr notice

#### Scenario: A re-cut pushes nothing

- **WHEN** `/ptp:plan-multiple` re-cuts a `NEEDS SPLIT` change per §4b
- **THEN** no allocation runs and no claim is pushed

#### Scenario: The default allocates locally and pushes nothing

- **WHEN** no configuration layer sets a valid `epic-id-generator` and a producer allocates a fresh epic
- **THEN** the producer runs the same script command, takes the local scan's next number, and no claim is pushed
