# Brainstorming always uses ptp-brainstorming; tdd-plugin governs everything else

## Intent
`tdd-plugin=superpowers` must keep switching planning, TDD, debugging, verification and code review
to the Superpowers skills. Brainstorming must ALWAYS run `ptp-brainstorming`, whatever
`tdd-plugin` says.

Why: the 0.20.0 brainstorm work (0084_01: intent-first framing, bounded search, facts cited from
code, smallest change on the existing architecture, the ~400-word capsule
Decision / Alternatives / Assumptions) lives only in `ptp-brainstorming`. Under
`tdd-plugin=superpowers`, `superpowers:brainstorming` replaces it and writes a free-form design
doc, so none of 0084_01 applies. The review rubric (0084_02) and the scout (0084_03) already run
under either value.

## Current behavior (v0.22.2) — every site that swaps brainstorming
- `commands/brainstorm.md:56,65,88`
- `commands/brainstorm-full.md:16`
- `commands/brainstorm-only.md:30,39,49`
- `commands/plan.md:10,59,184`
- `commands/plan-multiple.md:124,151`
- `skills/ptp-brainstorm-full/SKILL.md:77,95`
- `skills/ptp-brainstorm-full/behavior-tests.md:116` (asserts the swap)
- `skills/ptp-run-at-model/SKILL.md`:
  - part (h) and the `main=codex` skill-set directive say "Do NOT invoke the seven `ptp-*`
    replacement skills"
  - the Codex closure scope maps "brainstorm → `brainstorming`" and
    "plan → `brainstorming` + `writing-plans`"
- `workflows/ptp-full-apply.js` (check its brainstorm references)
- specs: `openspec/specs/run-at-model/spec.md`, `openspec/specs/superpowers-migration/spec.md`
- `README.md:19,81` (the `tdd-plugin` rows say it selects the whole skill set)

## Required behavior
1. Every brainstorm-producing step (`/ptp:brainstorm`, `/ptp:brainstorm-full`,
   `/ptp:brainstorm-only`, `/ptp:plan`'s brainstorm step, the `/ptp:plan-multiple` decompose
   brainstorm, and `/ptp:full`'s brainstorm phase) invokes `ptp-brainstorming` under both
   `tdd-plugin` values.
2. Under `tdd-plugin=superpowers`, the skill-set directive names SIX replacement skills
   (`ptp-writing-plans`, `ptp-test-driven-development`, `ptp-systematic-debugging`,
   `ptp-requesting-code-review`, `ptp-receiving-code-review`,
   `ptp-verification-before-completion`), and says `ptp-brainstorming` stays in force.
   Superpowers' SessionStart hook pushes `superpowers:brainstorming`; the directive must
   explicitly forbid it.
3. `main=codex` Superpowers delivery:
   - brainstorm delivers no Superpowers closure; the ptp skill is delivered instead
   - plan delivers `writing-plans` only
4. The `superpowers-output-override` paragraphs for brainstorm become dead text. Remove them from
   the brainstorm commands and skills; keep the override wherever other Superpowers skills still
   write.
5. The Superpowers presence/enabled hard stop still applies under `tdd-plugin=superpowers` to the
   commands that invoke Superpowers skills. Decide whether a pure brainstorm command
   (`brainstorm`, `brainstorm-only`) still needs it, and record the choice.
6. Update the behavior tests. Assert that brainstorming resolves to `ptp-brainstorming` under both
   values, and that planning, TDD and review still switch.
7. Update both specs, the README `tdd-plugin` row and the migration note, and add a changelog
   entry. Bump the version.

## Constraints
- No new config key. Brainstorming is simply removed from `tdd-plugin`'s scope.
- `ptp-review-brainstorm*` already uses the ptp rubric; leave it unchanged.
- Existing capsules are not migrated.

## Done when
- A `tdd-plugin=superpowers` run of `/ptp:brainstorm-full` writes a capsule in the
  `ptp-brainstorming` shape (intent-first; Decision / Alternatives / Assumptions).
- `/ptp:plan` under `tdd-plugin=superpowers` still uses `superpowers:writing-plans`.
- All behavior tests pass.
