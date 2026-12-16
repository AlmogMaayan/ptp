# Brainstorm — 0064_01_tdd-config-key

## Decision

Land a **new top-level** ptp config key `["tdd"]`, an **enum** of `advisory | mandatory` defaulting
to `advisory`, resolved through the same forgiving layered read as every other key (missing,
unparseable, or unrecognized value ⇒ `advisory`, never an error). This slice wires only the key: the
`openspec/specs/config/spec.md` requirement, the `ptp-config` registry entry and its editor handling,
the `ptp-workspace` layered-merge ownership row, and one `README §Configuration` table row. **No
consumer reads the resolved value in this slice** — the apply gate (`0064_02`), review enforcement
(`0064_03`), and planner testability/effort (`0064_04`) are the readers; `0064_05` bumps the version.

This mirrors the epic-0062 precedent (`review.autoRecutOnBudgetExceeded`): a config-key-first slice
that ships the writer + forgiving reader with the behavior deferred to a following slice.

## Material alternatives

1. **Enum `advisory | mandatory` vs boolean `mandatory: true|false`.** 0062 chose a plain JSON
   `boolean` for a pure on/off switch. TDD enforcement is chosen as an **enum of strings** instead,
   because the task fixes the two named values `advisory`/`mandatory`, because a named-mode reads
   naturally in prose and in the AskUserQuestion menu (like `codex.mode`, `telemetry.mode`,
   `parallel.mode`, all string enums), and because a third mode (e.g. a future `strict`) is more
   plausible for a discipline dial than for a feature toggle. The task itself specifies the enum, so
   this is settled; the alternative is recorded only to show the boolean shape was considered and
   rejected.

2. **Top-level `["tdd"]` vs a parent block `["tdd","mode"]` or `["review","tdd"]`.** The task fixes
   the path as top-level `["tdd"]`. This makes `tdd` the **first single-segment scalar key** in the
   registry — every existing key sits under a parent object (`codex`, `review`, `roles`, `telemetry`,
   `parallel`, `artifact`, `backlog`, `deploy`). The consequence is handled in design.md: a
   one-segment `jsonPath` has **no parent object** to shape-validate or create, so the editor's
   step-3 parent-shape STOP rules and step-5 parent-creation clause do not gain a `tdd` entry — the
   existing root-object check is the whole of `tdd`'s shape guard, and the key is set directly on the
   root. A parent block was rejected because it would invent structure the task did not ask for and
   would imply a sibling that does not exist.

3. **Owner of the key's validity rule in the `ptp-workspace` merge.** `ptp-workspace`'s *This
   contract owns no key's validity rule* paragraph maps each key to its owning skill. `tdd`'s owner
   is named as `ptp-test-driven-development` (the skill that already exists and will host the
   enforcement semantics the later slices consume), rather than leaving `tdd` ownerless or making the
   config spec its owner. This keeps the merge list's one-owner-per-key invariant intact.

## Assumptions

- **Autonomous mode, no clarifying questions.** The key name, path, enum values, default, and the
  four edit sites are all fixed by the task; interpretation is minimal.
- **Owner skill = `ptp-test-driven-development`.** Chosen for the `ptp-workspace` merge row because
  it exists and is the semantic home of TDD enforcement; the later slices flesh out its rule. No edit
  to that skill is made in this slice (out of scope) — only the ownership pointer is added.
- **README: exactly one table row, JSON sample block untouched.** The task says "add one README
  §Configuration table row"; the JSON example block (lines 50–62) is left as-is to stay within the
  literal scope. The row is placed immediately after the `review.*` rows, the nearest thematic
  neighbours (implementation discipline), while remaining a documented top-level key.
- **"Resolve-only / not-yet-consumed" note** is stated at the three discovery points (the editor
  value-selection subsection, the spec requirement, and the README effect line), mirroring how
  `review.minSeverity` announced it was resolved-but-unconsumed, so no reader concludes the key
  changes behavior today.
- **Editor STRICT / resolver FORGIVING** complementarity is preserved verbatim from the other enum
  keys: the editor offers only `advisory`/`mandatory`; the resolver ignores an invalid layer and
  degrades to `advisory`.

## Implementation plan (feeds tasks.md)

**Files to modify (4) + 1 spec delta:**

1. `openspec/changes/0064_01_tdd-config-key/specs/config/spec.md` (new delta) — `## ADDED
   Requirements` with one `### Requirement:` for the `tdd` key: schema (top-level `["tdd"]`), enum
   `advisory|mandatory`, default `advisory`, editor writes only a valid enum string, forgiving
   layered resolver (missing/unparseable/unrecognized ⇒ `advisory`), and the resolve-only clause.
   Scenarios: writing each value, default when unset, invalid layer ignored ⇒ advisory, no-behavior-
   change.
2. `skills/ptp-config/SKILL.md` — (a) registry entry `tdd` (label "TDD enforcement", jsonPath
   `["tdd"]`, kind `enum`, values advisory/mandatory, default `advisory`); (b) bump "twenty-two
   entries" → "twenty-three"; (c) step-2 menu item 23; (d) step-3 note that `tdd` is top-level so it
   adds no parent-shape STOP row (root-object check covers it); (e) step-4 `kind = enum (e.g. tdd)`
   subsection with the not-yet-consumed note; (f) step-5 note that `tdd` sets the root key directly
   (no parent creation); (g) step-6 error-table row + hard-rule row.
3. `skills/ptp-workspace/SKILL.md` — add `tdd` with owner `ptp-test-driven-development` to the *This
   contract owns no key's validity rule* key→owner list.
4. `README.md` §Configuration key-reference table — one row: `tdd` | `advisory \| mandatory` |
   `advisory` | effect line noting it is resolved but not yet consumed until the enforcement slices
   land.

**Data/contract changes:** one new enum config key; no schema migration (a forgiving reader means an
absent key resolves to the default, so existing config files need no change).

**Migration concerns:** none — additive key, default preserves today's behavior everywhere.

**Test plan:** grep assertions per edit site + `npx -y openspec validate 0064_01_tdd-config-key
--strict` + `node scripts/ptp-compact-lint.js`. No runtime code, so no unit tests.

**Rollback plan:** revert the four file edits and delete the change folder; because no consumer reads
the key and the default is `advisory`, removal is behavior-neutral.
