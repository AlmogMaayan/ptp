opus.medium

The work is entirely prose-contract editing across one behavior-bearing skill
(`skills/ptp-review-loop/SKILL.md`) and thirteen documentation touch points — no code, no tests, no
migrations. That caps the raw difficulty.

The reason it is not `sonnet` is precision-of-contract risk. `ptp-review-loop` is the single shared
protocol behind six commands and two `-full` orchestrators, so a sloppy edit to the convergence
definition silently changes behavior everywhere. The per-iteration steps are cross-referenced by
letter, the marker schema is consumed by `/ptp:status` and by `/ptp:review-fix`, and the `deferMarker`
return payload is a contract with the orchestrators. Getting the filter ordering (c1 before c2), the
fail-safe direction on unlabeled severities, the "not rejected, merely deprioritized" distinction, and
the absent-means-`low` back-compat rule all stated correctly requires holding several interacting
invariants in mind at once.

The reason it is not `opus.high` is that the design decisions are already made and written down —
`design.md` specifies the exact resolution pseudocode, the threshold→scope table, the step-(c) split,
the three reporting surfaces, the marker field, and a file-by-file prose table. The apply run is
faithful transcription against an explicit map, with the main hazards being omission (missing one of
the thirteen prose files) and over-reach (editing a sibling slice's files), both of which task 7's
checks catch mechanically.
