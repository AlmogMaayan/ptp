## Decision

Extend the one existing *Auto re-cut slices* bullet of `skills/ptp-full/SKILL.md` *Terminal report* (`:285-296`) in place.  No new section and no reference file are added.

The bullet gains `opus` as a third trigger name, beside `NEEDS SPLIT` and the budget halt's state (`:287-289`).

For an `opus` split it also relays each child's own apply rating.  That rating already sits in the re-cut's step-6 report, which carries each slice's recommended apply model/effort (`commands/plan-multiple.md:327`), so nothing is re-derived.

A child rated `opus`, or whose `proposal.md` `## Build state` line is `RED` (`skills/ptp-artifact-contract/SKILL.md:87-94`), is marked **kept**.

The bullet names each `opus` fallback and each failed `opus` attempt.  A failed attempt is one that reached `/ptp:plan-multiple`, neither split nor fell back, and did not STOP the run.

A decline that never reached `/ptp:plan-multiple` is not named.  No `opus` decline, fallback or failed attempt is named as a stopped lineage or recommends `/ptp:plan-multiple <id>`, unlike the guard and cap sentence at `:293-295`.

The render condition (`:285-287`) widens so that an `opus` fallback or failed attempt alone still renders the section.

The `full-plan` requirement *Terminal report names every auto re-cut slice* (`openspec/specs/full-plan/spec.md:539-560`) is MODIFIED to match.

## Alternatives

- **Put the report rules in `skills/ptp-full/references/opus-recut.md`.**  Rejected: slice `0103_03` owns that file, and the bullet would need its own pointer anyway.  An inline clause costs about as many words.
- **Re-read each child's `effort.md` for its rating.**  Rejected: the step-6 report already carries it, and `:291-292` says the bullet relays that report verbatim.
- **Name every decline too.**  Rejected: the request wants a declined attempt to be a true no-op.  A run with no attempt that reached `/ptp:plan-multiple` must report exactly as today.

## Assumptions

- Slice `0103_03` defines the term "opus trigger" in `skills/ptp-full/references/opus-recut.md`.  This slice only points there and does not read it.
- `skills/ptp-full/SKILL.md` measures 8,061 body words against the 10,000 cap (`scripts/check-prompt-budgets.js:31,80`).  This slice adds under 120 words.
- No script asserts the bullet's text.  A grep over `scripts/` for "Auto re-cut slices" finds nothing, so the checks are greps plus the existing suites.
- `scripts/check-prompt-budgets.js` already reports 8 violations in two backlog commands.  This slice must add none.
