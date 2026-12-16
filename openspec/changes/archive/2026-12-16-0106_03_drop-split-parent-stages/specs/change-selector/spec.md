## MODIFIED Requirements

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
