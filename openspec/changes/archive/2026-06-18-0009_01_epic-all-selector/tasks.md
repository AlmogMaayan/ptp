# Tasks — 0009_01_epic-all-selector

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement task-by-task.
> These are markdown artifacts (no executable test suite); "verification" means contract review of
> the edited SKILL.md against the spec delta plus an OpenSpec validation. All edits are to the single
> file `skills/ptp-change-selector/SKILL.md`.

## 1. §2 grammar table — add the `epic:all` row

- [x] 1.1 In `skills/ptp-change-selector/SKILL.md` §2, add a grammar-table row for `epic:all`
      (example `epic:all`) resolving to "All active changes across every epic, `(epic, story)`
      ascending, legacy ids appended after".
- [x] 1.2 Place the new row at a priority **above** the generic `epic:XXXX` row so `epic:all` is
      classified as the all-selector (first match wins), not parsed as an epic number "all". Adjust
      the priority numbering as needed to keep the column consistent.

## 2. §2 classification rules — add the rule + reserved-token note

- [x] 2.1 Add a classification rule **ahead of** the generic `epic:` rule: "Equals `epic:all`
      exactly (case-sensitive) → all-active selector." This is an exact-equality match, not a
      prefix/`startswith` match — `epic:all ` (trailing space), `epic:allfoo`, `epic:ALL` are NOT the
      all-selector.
- [x] 2.2 Keep the existing "Starts with `epic:` → epic selector; parse for optional ` story:NN`
      suffix" rule for all other `epic:…` inputs (unchanged).
- [x] 2.3 Extend the reserved-prefix note: `epic:`/`story:` remain reserved prefixes; `all` is
      reserved **within the `epic:` namespace** (so `epic:all` is unambiguous); a bare id may not be
      `epic:`-prefixed. Do NOT forbid a bare id literally named `all`: the reservation is scoped to
      the `epic:` namespace and the bare-id form is unchanged, so a legacy folder named `all` stays
      resolvable by exact bare-id match (purely additive).

## 3. §3 resolution algorithm — add the `epic:all` switch case + consumer note

- [x] 3.1 Add an `epic:all` case to the §3 switch, ahead of the `epic:XXXX` case: if the active list
      is empty → STOP with a clear "no active changes" message; otherwise return the full active list
      with epic-prefixed ids sorted `(epic, story)` ascending and legacy/unprefixed appended after in
      listed order.
- [x] 3.2 State explicitly that this set and ordering are **identical** to the empty-selector "all
      active changes" default already described in §3 (do not introduce a divergent ordering).
- [x] 3.3 Add a sentence (in §2/§3 or the §5 Role B note) that `epic:all` is immediately available to
      every existing set-capable consumer (review, apply, archive, etc.) the moment it lands — no
      per-command change required.

## 4. Verification (maps to proposal Success criteria)

- [x] 4.1 Confirm the §2 table has an `epic:all` row above `epic:XXXX` resolving to "all active
      changes across every epic, `(epic, story)` ascending, legacy ids appended after".
- [x] 4.2 Confirm the §2 classification rule for `epic:all` matches by exact equality (not prefix)
      and is case-sensitive, precedes the generic `epic:` rule, and that `all` is documented as
      reserved within the `epic:` namespace (a bare id may not be `epic:`-prefixed; a legacy folder
      literally named `all` remains resolvable by exact bare-id match).
- [x] 4.3 Confirm the §3 switch has an `epic:all` case returning the canonical ordering and STOPping
      on no active changes, stated as identical to the empty default's "all active" set.
- [x] 4.4 Confirm the consumer-availability note is present.
- [x] 4.5 Run `npx -y openspec validate 0009_01_epic-all-selector --strict` and confirm it passes.
