# Design — 0009_01_epic-all-selector

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement the tasks in
> `tasks.md` task-by-task.

**Goal:** Add a named `epic:all` selector to the shared `ptp-change-selector` grammar that resolves
to all active changes across every epic in the canonical `(epic, story)`-ascending-then-legacy order.

**Architecture:** A docs/spec change to one shared markdown file (`skills/ptp-change-selector/SKILL.md`).
Three scoped, additive edits — a §2 grammar-table row, a §2 classification rule + reserved-token
note, and a §3 resolution switch case — plus a consumer-availability note. No source other than
SKILL.md is touched, and SKILL.md is edited only in apply, not in this planning slice.

## Component map

```
skills/ptp-change-selector/SKILL.md
  §2 Selector grammar
    ├── grammar table     → ADD row `epic:all` (priority ABOVE `epic:XXXX`)
    └── classification     → ADD rule "Equals `epic:all` exactly (case-sensitive)
        rules                  → all-active selector" (BEFORE generic `epic:` rule)
                             → EXTEND reserved-prefix note: `all` reserved within the
                               `epic:` namespace; bare id may not be `epic:`-prefixed
                               (a legacy folder named `all` is still a valid bare id)
  §3 Resolution algorithm
    └── switch on selector → ADD case `epic:all`:
          if list empty → STOP "no active changes"
          else return full active list, epic-prefixed sorted (epic, story) asc,
            legacy/unprefixed appended after in listed order
        + consumer note: epic:all is immediately available to every set-capable
          consumer via §3 (no per-command change)
```

## Why higher priority than `epic:XXXX`

§2 is "first match wins". Epics are 4-digit numeric (`^\d{4}_`), so `all` can never be a real epic
number — but the *generic* `epic:` classifier would still attempt to parse the token after `epic:`
as an epic and fail on `all`. Classifying `epic:all` first removes that ambiguity entirely: the
exact, case-sensitive literal `epic:all` is the all-selector; any other `epic:…` falls through to
the existing `epic:XXXX` / `epic:XXXX story:NN` handling unchanged.

## Ordering — reuse, do not reinvent

The §3 prose already defines the canonical ordering for a resolved set mixing epic-prefixed and
legacy ids (the empty-default "all active changes" case): epic-prefixed sorted `(epic, story)`
ascending, legacy/unprefixed appended after in listed order. `epic:all` returns **that exact set in
that exact order** — it is the explicit, named spelling of the empty default's "all active" set, not
a new ordering. The spec delta and tasks reference this identity explicitly so a maintainer does not
introduce a divergent ordering.

## Edge cases

| Situation | Behavior |
|-----------|----------|
| `epic:all` with ≥1 active change | Return full active list in canonical order. |
| `epic:all` with zero active changes | STOP "no active changes" (clear message). |
| `epic:ALL`, `epic:All`, `epic:all ` (trailing space) | Not the all-selector — exact, case-sensitive match only. |
| Bare id literally `all` | Not classified via `epic:` (the `all` reservation is scoped to the `epic:` namespace). A legacy folder literally named `all` is still resolvable by exact bare-id match — purely additive, the bare-id form is unchanged. |
| Other `epic:…` (e.g. `epic:0008`) | Unchanged — falls through to the existing `epic:XXXX` rule. |

## Files

- **Modify (in apply, not this slice):** `skills/ptp-change-selector/SKILL.md` — §2 grammar table,
  §2 classification rules, §3 resolution switch + consumer note.

## Test plan

This is a documentation (markdown) artifact — there is no executable test suite. Verification is by
contract review of the (planned) SKILL.md edits against the spec delta plus an OpenSpec validation:

- Confirm the §2 table has an `epic:all` row above `epic:XXXX`.
- Confirm the §2 classification rule for `epic:all` is exact/case-sensitive and precedes the generic
  `epic:` rule (matching `epic:all` exactly, not by prefix), and that `all` is documented as reserved
  within the `epic:` namespace (the bare-id form is unchanged — a legacy folder named `all` stays
  resolvable).
- Confirm the §3 switch has an `epic:all` case returning the canonical ordering and STOPping on no
  active changes.
- Confirm the consumer-availability note is present.
- `npx -y openspec validate 0009_01_epic-all-selector --strict` passes.

## Rollback

Purely additive and docs-only. Rollback = revert the three SKILL.md edits. No data or state
migration.
