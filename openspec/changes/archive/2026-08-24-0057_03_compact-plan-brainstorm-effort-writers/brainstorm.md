# Brainstorm — 0057_03_compact-plan-brainstorm-effort-writers

Autonomous brainstorm run inline by `/ptp:plan` (no clarifying questions; assumptions documented below).

## Decision

Make the three writer surfaces — `/ptp:plan`, the three `/ptp:brainstorm*` commands, and `/ptp:effort` —
emit the compact artifact contract defined by `0057_02_compact-artifact-contract-and-schema`, by
**deleting** the prose that forces duplication rather than by adding word limits on top of it. Concretely:
`/ptp:plan` stops writing `TLDR.md`, writes `design.md` only when a non-obvious decision/invariant/
interface/failure-or-migration behavior exists, writes concise agent-executable checkboxes that each carry
their own automated verification, and loses its ~40-line mirror of the effort rubric; the brainstorm
commands persist a decision capsule (decision, material alternatives, assumptions) instead of a full design
document; `/ptp:effort` writes exactly one `model.effort` line and persists no justification and no
`roles.main=codex` note. Writers reference the contract; they never restate its shapes.

## Material alternatives

- **Word limits on the existing contract (analysis option A).** Rejected: the section lists in
  `commands/plan.md` and the review rubrics regenerate the removed prose, so the saving is unstable
  (analysis estimates 20–40% and calls it unreliable).
- **Restructure the writer commands into thin front doors (100–300 words) in this slice.** Rejected: that is
  general prompt-body compaction, owned by `0057_06_prompt-and-codex-payload-compaction`. Doing it here would
  collide with that slice and mix two review surfaces in one change.
- **Ship writers and readers together in one change.** Rejected: the decomposition deliberately splits them
  (`0057_04` owns readers and review rubrics) so each stays independently shippable; the analysis requires
  readers to tolerate **both** formats regardless, so a writer-only slice is safe on its own.
- **Delete stale `TLDR.md`/`design.md` on re-plan.** Split decision: `design.md` is an implementation input,
  so a stale one is obsolete truth standing next to current truth and is removed; `TLDR.md` is human-facing
  and is not an input to anything, so it is left in place and simply never created or read again.

No material alternative exists for the one-line `effort.md` shape or for dropping the `TLDR.md` write — the
analysis states both as decisions with quantitative support, and every consumer already reads only line 1.

## Assumptions

- `0057_02` publishes (a) an authoritative compact-artifact-contract capability naming the proposal/design/
  tasks/effort/brainstorm shapes and the current-state-only rule, and (b) a deterministic compactness linter
  invocable as a single command over a change id. Its exact document path and linter invocation are resolved
  from `0057_02`'s delivered artifacts at apply time rather than guessed here.
- `## Success criteria` survives in the compact proposal shape as a **conditional** section, present only
  when `tasks-authoring`'s relocation branch (or a genuinely non-obvious observable outcome) needs it. Without
  that, the compact four-section proposal would have nowhere to put a relocated manual-verification intent and
  the "intent is never deleted" guarantee would break.
- Readers still expecting the old shape between this slice and `0057_04` degrade to advisory,
  non-blocking findings (`commands/review-plan.md` step 7 already caps its `effort.md` check at Medium).
- `skills/ptp/SKILL.md`'s command-output table is documentation owned by `0057_05`; it is not edited here.
