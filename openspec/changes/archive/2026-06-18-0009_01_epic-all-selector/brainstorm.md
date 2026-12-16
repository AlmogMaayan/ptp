# Brainstorm — 0009_01_epic-all-selector

> Autonomous-mode design doc. Assumptions are documented inline in the Assumptions subsection;
> no clarifying questions were asked and no mid-flow approval was solicited.

## Context

`skills/ptp-change-selector/SKILL.md` is the single source of truth for how every ptp command
resolves a change argument. §2 defines the selector grammar (a priority-ordered classification
table plus classification rules), and §3 defines the deterministic, stateless resolution algorithm
(a switch over selector forms). Today the grammar recognizes `epic:XXXX`, `epic:XXXX story:NN`,
`story:NN`, a bare id, and empty. The **empty** selector defers to each command's own default — and
for set-capable consumers (review, apply, archive, …) that default is conventionally "all active
changes" sorted `(epic, story)` ascending with legacy/unprefixed ids appended after (the ordering
rule already spelled out in the prose under §3).

There is currently **no explicit, named way** to say "operate on every active change across every
epic." A user who wants that has to rely on the empty-selector default, which is implicit and
command-specific. The upcoming `/ptp:archive-and-deploy` command (slice 0009_02) wants an explicit
"everything" selector, and so do existing set-capable consumers. This slice adds that named
selector — `epic:all` — to the shared grammar so it lands once and is immediately usable by every
set-capable consumer, with no per-command change.

This is a **docs/spec change to one shared markdown file's grammar**. It introduces no command and
touches no source other than the (planned, not implemented here) edits to SKILL.md.

### Assumptions

- **A1 — Naming.** `epic:all` reuses the existing `epic:` prefix namespace rather than inventing a
  new top-level token (e.g. `all` or `*`). This keeps the grammar surface small and reads naturally
  ("epic = all"). `all` becomes reserved within the `epic:` namespace only (the bare-id form is
  unchanged).
- **A2 — Semantics = empty default's "all active" set.** `epic:all` resolves to exactly the same
  set and ordering the empty-selector "all active changes" default already produces for set-capable
  consumers: epic-prefixed ids sorted `(epic, story)` ascending, then legacy/unprefixed ids appended
  in listed order. It is the *explicit, named* form of that set — not a new ordering.
- **A3 — Case-sensitive, exact.** `epic:all` is matched exactly and case-sensitively. `epic:ALL`,
  `epic:All`, `epic:all `, etc. are NOT the all-selector. (`epic:` parsing is already case/format
  strict; epics are 4-digit numeric, so `all` cannot collide with a real epic number.)
- **A4 — Empty stays as-is.** The empty selector still defers to each command's own default. We do
  NOT redefine empty to mean `epic:all`; we only add `epic:all` as the *explicit* spelling. (A
  command's empty default may *be* "all active changes", but that is the command's choice; `epic:all`
  makes it explicit and command-independent.)
- **A5 — STOP on no active changes.** When there are zero active changes, `epic:all` STOPs with a
  clear message, mirroring how `epic:XXXX` STOPs when an epic has no changes.

## Goals

- Add a named `epic:all` selector to the §2 grammar that resolves to all active changes across every
  epic, `(epic, story)` ascending with legacy/unprefixed appended after.
- Classify `epic:all` as the all-selector with **higher priority** than the generic `epic:XXXX`
  rule, so it is never parsed as an epic number literally named "all".
- Add the matching `epic:all` case to the §3 resolution switch, returning the full active-change
  list in the canonical ordering, STOPping when there are no active changes.
- Make `all` reserved within the `epic:` namespace (so `epic:all` is unambiguous) and state that a
  bare id may not start with `epic:`. The reservation does not change the bare-id form — a legacy
  folder literally named `all` remains resolvable by exact bare-id match.
- Document that `epic:all` is immediately available to every existing set-capable consumer the
  moment it lands — no per-command change required.

## Non-goals

- The `/ptp:archive-and-deploy` command itself (slice 0009_02) and README/registration (0009_03).
- Changing the meaning of the **empty** selector, the `epic:XXXX`, `epic:XXXX story:NN`, `story:NN`,
  or bare-id forms.
- A wildcard/glob grammar, multi-epic ranges, or filtering predicates beyond "all active".
- Touching any consumer command's body (no per-command edits) or editing SKILL.md in this slice —
  this slice only *specifies* the grammar change as an OpenSpec change.

## Alternatives considered

1. **New `epic:all` selector under the existing `epic:` prefix (CHOSEN).** Adds one grammar row,
   one classification rule (ahead of generic `epic:`), and one resolution case. Reuses the reserved
   `epic:` namespace, reads naturally, zero collision risk (epics are 4-digit numeric so `all` is
   unambiguous), and is automatically inherited by every set-capable consumer via §3. Smallest,
   most consistent surface.

2. **A bare top-level token `all` (REJECTED).** e.g. typing just `all`. Shorter, but it collides
   with the bare-id form (a folder could in principle be named `all` under the legacy
   `^[a-z0-9-]+$` form), forcing a special-case carve-out in the bare-id classifier and muddying the
   "bare id = exact folder match" rule. Reserving `all` only *within* the `epic:` namespace is a
   cleaner, more contained reservation.

3. **A glob/wildcard like `epic:*` or `*` (REJECTED).** More general but over-engineered (YAGNI):
   no use case needs partial wildcards or ranges, and `*` invites shell-quoting hazards on the
   command line. `epic:all` is a single, explicit, literal token — easier to document, validate,
   and reason about.

4. **Redefine empty to equal `epic:all` (REJECTED).** Tempting (empty already means "all active"
   for many set-capable consumers), but empty's contract is "defer to the command's own default",
   and not every consumer's default is "all active" — collapsing them would change existing
   behavior. Keeping `epic:all` purely additive preserves every current default.

## Design

Three edits to `skills/ptp-change-selector/SKILL.md` (specified here, implemented in apply):

**§2 grammar table.** Add a row for the all-selector at a priority **above** the generic
`epic:XXXX` row:

| Priority | Form | Example | Resolves to |
|----------|------|---------|-------------|
| 0 (new) | `epic:all` | `epic:all` | All active changes across every epic, `(epic, story)` ascending, legacy ids appended after |
| 1 | `epic:XXXX` | `epic:0008` | (unchanged) |
| … | … | … | … |

(The exact priority numbering will follow whatever renumbering keeps "first match wins" correct —
the key invariant is `epic:all` is classified **before** `epic:XXXX`.)

**§2 classification rules.** Insert, ahead of the generic `epic:` rule:
- "Equals `epic:all` exactly (case-sensitive) → all-active selector." (Exact equality, not a
  prefix match — `epic:all `, `epic:allfoo`, `epic:ALL` are NOT the all-selector.)
Then keep the existing "Starts with `epic:` → epic selector …" rule for everything else. Clarify
that `all` is **reserved within the `epic:` namespace** (so `epic:all` is unambiguous) and a bare id
may not start with `epic:` (extending the existing "`epic:`/`story:` are reserved prefixes" note).
The reservation is scoped to the `epic:` namespace only and does not change the bare-id form.

**§3 resolution switch.** Add a case ahead of (or alongside) the `epic:XXXX` case:
```
- epic:all:
    if list is empty → STOP "no active changes"
    return full active list, epic-prefixed sorted (epic, story) ascending,
      legacy/unprefixed appended after in listed order
```
This is *identical ordering* to the empty-selector "all active changes" default already described
in the §3 prose — `epic:all` is the explicit, named form of that exact set.

**Consumer note.** Add a sentence (in §2/§3 or the §5 Role B note) that `epic:all` is immediately
available to every existing set-capable consumer (review, apply, archive, etc.) the moment the
grammar lands — because consumers resolve through §3, no per-command change is required.

## Risks & edge cases

- **Classification ordering bug.** If `epic:all` is placed *after* the generic `epic:` rule, the
  parser could try to read `all` as an epic number and fail. Mitigation: the new rule is explicitly
  higher priority / placed first; a spec scenario asserts `epic:all` classifies as the all-selector.
- **No active changes.** `epic:all` on an empty `openspec/changes/` STOPs with a clear message
  (assumption A5). Spec scenario covers this.
- **Case/whitespace variants.** `epic:ALL`, `epic:all ` (trailing space) are not the all-selector
  (A3). Documented as exact, case-sensitive match.
- **`all` reserved within the `epic:` namespace only.** `all` is reserved within the `epic:`
  namespace (so `epic:all` is unambiguous), and a bare id may not start with `epic:`. The reservation
  is scoped to the `epic:` namespace only and does NOT change the bare-id form: a legacy folder
  literally named `all` (matching the legacy `^[a-z0-9-]+$` bare-id form) remains resolvable by exact
  bare-id match. This keeps the change purely additive — no existing selector form changes meaning —
  and keeps "bare id = exact folder match" intact for every legacy id, including `all`.
- **Scope creep.** Risk of pulling the new command in. Mitigation: explicit Non-goal; this slice is
  grammar-only.

## Success criteria

- §2 grammar table has an `epic:all` row resolving to "all active changes across every epic,
  `(epic, story)` ascending, legacy ids appended after", at higher priority than `epic:XXXX`.
- §2 classification rules contain a rule matching "Equals `epic:all` exactly (case-sensitive) →
  all-active selector" ahead of the generic `epic:` rule, and `all` is documented as reserved within
  the `epic:` namespace (the bare-id form is unchanged).
- §3 has an `epic:all` switch case returning the full active list in canonical ordering and STOPping
  when there are no active changes.
- The doc notes `epic:all` is immediately usable by every existing set-capable consumer with no
  per-command change.
- `npx -y openspec validate 0009_01_epic-all-selector --strict` passes.
