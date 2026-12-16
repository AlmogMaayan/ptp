# change-selector — spec delta for `0009_01_epic-all-selector`

## ADDED Requirements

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
