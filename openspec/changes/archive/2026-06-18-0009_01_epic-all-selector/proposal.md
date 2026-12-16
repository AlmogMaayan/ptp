# Proposal — 0009_01_epic-all-selector

## Why

The shared `ptp-change-selector` grammar has no **explicit, named** way to say "operate on every
active change across every epic." Today that set is only reachable implicitly through the empty
selector, whose contract is "defer to the command's own default" — which is command-specific and not
self-documenting. Set-capable consumers (review, apply, archive, …) and the upcoming
`/ptp:archive-and-deploy` command (slice 0009_02) want an explicit "everything" selector. Adding one
named selector to the shared grammar makes it land once and become usable by every set-capable
consumer with no per-command change.

## What Changes

- Extend the shared `ptp-change-selector` skill grammar (`skills/ptp-change-selector/SKILL.md`) to
  recognize a new `epic:all` selector that resolves to **all active changes across every epic**,
  sorted `(epic, story)` ascending with legacy/unprefixed ids appended after — the same "all active
  changes" set the empty-selector default produces, but as an explicit, named selector.
- §2 grammar table: add an `epic:all` row (example `epic:all`) at **higher priority** than
  `epic:XXXX`, resolving to "All active changes across every epic, `(epic, story)` ascending, legacy
  ids appended after".
- §2 classification rules: add a rule matching "Equals `epic:all` exactly (case-sensitive) →
  all-active selector" ahead of the generic `epic:` rule; keep `epic:`/`story:` as reserved prefixes
  and clarify `all` is reserved within the `epic:` namespace (a bare id may not start with `epic:`).
  The reservation is scoped to the `epic:` namespace only and does not change the bare-id form — a
  legacy folder literally named `all` remains resolvable by exact bare-id match.
- §3 resolution algorithm: add an `epic:all` switch case returning the full active-change list sorted
  `(epic, story)` ascending with legacy/unprefixed appended after (identical ordering to the empty
  default's "all active changes" set); STOP with a clear message if there are no active changes.
- Note that `epic:all` is immediately available to every existing set-capable consumer (review,
  apply, archive, etc.) the moment it lands — no per-command change required.

## Context

Part of splitting 'add /ptp:archive-and-deploy command with epic:all/XXXX/change-id/story-id selector' into slices 0009_01_epic-all-selector, 0009_02_archive-and-deploy-command, 0009_03_readme-and-registration. This slice has no dependencies on other slices.

`skills/ptp-change-selector/SKILL.md` is the single source of truth for change-id format, selector
grammar (§2), the deterministic stateless resolution algorithm (§3), and epic allocation. Every ptp
command that takes a change argument resolves through it rather than restating the rules. §2 today
recognizes `epic:XXXX`, `epic:XXXX story:NN`, `story:NN`, a bare id, and empty; the empty form defers
to each command's own default. The §3 prose already specifies the canonical ordering for a resolved
set that mixes epic-prefixed and legacy ids: epic-prefixed sorted `(epic, story)` ascending, legacy
appended after in listed order. This slice reuses that exact ordering for a new named selector.

## Goals

- A named `epic:all` selector resolves to all active changes across every epic, `(epic, story)`
  ascending with legacy/unprefixed appended after — the explicit form of the empty default's "all
  active changes" set.
- `epic:all` is classified as the all-selector with higher priority than `epic:XXXX`, so it is never
  parsed as an epic number literally named "all".
- `epic:all` STOPs with a clear message when there are no active changes.
- `all` is reserved within the `epic:` namespace (so `epic:all` is unambiguous); a bare id may not be
  `epic:`-prefixed. A legacy folder literally named `all` remains resolvable by exact bare-id match —
  the reservation is purely additive and does not change the bare-id form.
- Every existing set-capable consumer inherits `epic:all` immediately via §3, with no per-command
  change.

## Non-goals

- The `/ptp:archive-and-deploy` command itself (slice 0009_02) and its README/registration
  (slice 0009_03).
- Changing the meaning of the empty selector or the `epic:XXXX`, `epic:XXXX story:NN`, `story:NN`, or
  bare-id forms.
- A wildcard/glob grammar, multi-epic ranges, or filtering predicates beyond "all active".
- Editing any consumer command body or editing SKILL.md outside the scoped grammar additions.

## Alternatives considered

- **New `epic:all` selector under the existing `epic:` prefix (CHOSEN).** One grammar row, one
  classification rule ahead of generic `epic:`, one resolution case. Reuses the reserved `epic:`
  namespace, reads naturally, zero collision risk (epics are 4-digit numeric so `all` is
  unambiguous), and is automatically inherited by every set-capable consumer through §3.
- **A bare top-level token `all` (REJECTED).** Shorter, but collides with the bare-id form (a legacy
  folder could be named `all`), forcing a special-case carve-out in the bare-id classifier.
  Reserving `all` only within the `epic:` namespace is cleaner and more contained.
- **A glob/wildcard like `epic:*` or `*` (REJECTED).** Over-engineered (YAGNI): no use case needs
  partial wildcards or ranges, and `*` invites shell-quoting hazards. `epic:all` is a single
  explicit literal token.
- **Redefine empty to equal `epic:all` (REJECTED).** Empty's contract is "defer to the command's own
  default", and not every consumer's default is "all active" — collapsing them would change existing
  behavior. Keeping `epic:all` purely additive preserves every current default.

## Design

Three scoped edits to `skills/ptp-change-selector/SKILL.md` (specified here; implemented in apply):

1. **§2 grammar table.** Add an `epic:all` row (example `epic:all`) resolving to "All active changes
   across every epic, `(epic, story)` ascending, legacy ids appended after", placed at a priority
   **above** the generic `epic:XXXX` row. The load-bearing invariant is that `epic:all` is classified
   before `epic:XXXX` (first match wins).

2. **§2 classification rules.** Insert, ahead of the generic `epic:` rule: "Equals `epic:all` exactly
   (case-sensitive) → all-active selector." Keep the existing "Starts with `epic:` → epic
   selector …" rule for everything else. Extend the reserved-prefix note: `epic:`/`story:` remain
   reserved prefixes, `all` is reserved within the `epic:` namespace, and a bare id may not be
   `epic:`-prefixed. The reservation is scoped to the `epic:` namespace only — a legacy folder
   literally named `all` remains resolvable by exact bare-id match.

3. **§3 resolution switch.** Add an `epic:all` case ahead of the `epic:XXXX` case: if the active list
   is empty → STOP "no active changes"; otherwise return the full active list with epic-prefixed ids
   sorted `(epic, story)` ascending and legacy/unprefixed appended after in listed order — identical
   ordering to the empty default's "all active changes" set. Add a sentence noting `epic:all` is
   immediately available to every existing set-capable consumer (review, apply, archive, etc.) via
   §3, with no per-command change required.

## Risks & edge cases

- **Classification ordering.** If `epic:all` were placed *after* the generic `epic:` rule, the parser
  could try to read `all` as an epic number and fail. Mitigation: the new rule/row is explicitly
  higher priority; a spec scenario asserts `epic:all` classifies as the all-selector.
- **No active changes.** `epic:all` on an empty `openspec/changes/` STOPs with a clear message.
- **Case/whitespace variants.** `epic:ALL`, `epic:all ` are not the all-selector (exact,
  case-sensitive match).
- **`all` reservation boundary.** Reserving `all` within the `epic:` namespace keeps the bare-id rule
  ("bare id = exact folder match") intact; the reservation note makes the boundary explicit.
- **Scope creep.** Risk of pulling the new command in. Mitigation: explicit Non-goal; grammar-only.

## Impact

- Affected spec capability: new `change-selector` capability (spec delta in this slice's
  `specs/change-selector/spec.md`). No existing `change-selector` spec exists, so this is a new
  capability.
- Affected source (in apply, not this slice): `skills/ptp-change-selector/SKILL.md` only.
- Backwards compatibility: purely additive — no existing selector form changes meaning; every current
  command default is preserved.
- Consumers: every set-capable consumer inherits `epic:all` automatically through §3; no per-command
  edit.
- Telemetry / migration: none.

## Success criteria

- §2 grammar table has an `epic:all` row resolving to "all active changes across every epic,
  `(epic, story)` ascending, legacy ids appended after", at higher priority than `epic:XXXX`.
- §2 classification rules contain a rule matching "Equals `epic:all` exactly (case-sensitive) →
  all-active selector" ahead of the generic `epic:` rule, and document `all` as reserved within the
  `epic:` namespace (a bare id may not start with `epic:`; a legacy folder literally named `all`
  remains resolvable by exact bare-id match).
- §3 has an `epic:all` switch case returning the full active list in canonical ordering and STOPping
  when there are no active changes.
- The doc notes `epic:all` is immediately usable by every existing set-capable consumer with no
  per-command change.
- `npx -y openspec validate 0009_01_epic-all-selector --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0009_01_epic-all-selector\brainstorm.md`
- File being changed (in apply): `skills/ptp-change-selector/SKILL.md` (§2 and §3)
- Pattern reference: `openspec/changes/0008_01_version-command-and-shared-skill/` (artifact shapes)
