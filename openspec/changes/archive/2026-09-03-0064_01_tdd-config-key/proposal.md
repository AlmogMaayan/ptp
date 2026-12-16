# Add top-level `tdd` config key

## Why

ptp's TDD discipline is stated in prose but nothing lets a user make it enforceable. The epic
strengthens that discipline and adds a `tdd` config key the apply gate, the review loop, and the
planner will read. This first slice lands only the key — its schema, its editor, and its forgiving
reader — with **no behavior change**: everything else in the epic reads it, but no consumer reads it
yet. Splitting the key out first gives the later slices a stable key name, default, and resolution
contract to build on, exactly as `0062_01` did for `review.autoRecutOnBudgetExceeded`.

## What Changes

- **`openspec/specs/config/spec.md`** gains one `## ADDED` requirement for a **top-level** key
  `["tdd"]`, an enum of `advisory | mandatory` defaulting to `advisory`, written by `/ptp:config` as
  a JSON string and resolved through the forgiving layered read `ptp-workspace` owns (a missing,
  unparseable, or unrecognized value degrades to `advisory`, never an error). The requirement states
  the key is **resolve-only** in this slice — no consumer acts on it.
- **`skills/ptp-config/SKILL.md`** gains an `enum`-kind registry entry (label "TDD enforcement",
  jsonPath `["tdd"]`, values `advisory`/`mandatory`, default `advisory`), the parameter-count bump
  (twenty-two → twenty-three), its step-2 menu line, a step-3 note that `tdd` is **top-level** so it
  adds no parent-shape STOP row (the root-object check already covers it), a step-4 value-selection
  subsection (`AskUserQuestion` offering `advisory` / `mandatory`, written as a JSON string), a
  step-5 note that the key is set on the root directly with no parent to create, and step-6
  error-table + hard-rule rows.
- **`skills/ptp-workspace/SKILL.md`** gains `tdd` in the *This contract owns no key's validity rule*
  key→owner list, owned by `ptp-test-driven-development`, so the merge contract's one-owner-per-key
  invariant stays intact.
- **`README.md` §Configuration** gains one key-reference row: `tdd` | `advisory | mandatory` |
  `advisory` | effect line, noting the key is resolved but not yet consumed.

This slice makes **no behavioral change**: the resolved value is read into nothing yet. `0064_02`
onward consume it.

## Build state

GREEN

## Context

`tdd` is the registry's **first single-segment scalar key** — every existing key sits under a parent
object — so the editor's parent-shape and parent-creation clauses gain no `tdd` entry; design.md
records that decision.

Part of splitting `Strengthen ptp's TDD discipline and add a tdd config key that makes it enforceable`
into slices `0064_01_tdd-config-key`, `0064_02_apply-tdd-gate-and-test-entry`,
`0064_03_review-tdd-enforcement`, `0064_04_planner-testability-and-effort`, `0064_05_version-bump`.
This slice has no dependencies — it is planned first.
