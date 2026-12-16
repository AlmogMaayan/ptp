opus.medium

The work is three files: a prose-contract edit to `agents/ptp-review.md` (one new precondition bullet,
a two-part filter, three qualified bullets, two Phase 2 sentences, an extended return-value section, two
hard rules), a four-line schema addition in `workflows/ptp-full-apply.js`, and two report-line edits in
`skills/ptp-full-apply/SKILL.md`. No code logic, no tests, no migrations, no new files. That caps the
raw difficulty well below the epic's first slices.

It is not `sonnet` because the file being edited is the agent the entire `/ptp:full` and
`/ptp:full-apply` pipeline gates on, and the edit is *parity transcription* rather than free authoring:
every clause must match 0040_02's already-decided contract exactly — same layered resolution and
forgiving-reader posture, same lattice, same fail-safe direction on unlabeled severities, same
manual-check-before-partition ordering, same seven bucket-semantics rows. A clause that drifts produces
the very cross-path divergence this slice exists to remove, and it would do so silently. Two adjacent
hazards need holding in mind at once: `minSeverity` must be a single run-wide value while
`MAX_ITERATIONS` stays per-phase, and the schema field must be optional and non-enum so a missing or
malformed value can never fail a converged story through the `BOTH_PHASES_DONE` gate.

It is not `opus.high` because every decision is already written down. `design.md` gives an explicit edit
map keyed to the exact bullets, the exact schema lines, and the exact report items, plus a
"what this slice does not touch" table naming the three sibling slices' territory. The apply run is
faithful transcription against that map; the real hazards are omission and over-reach, and tasks 7, 8, 9,
and 10 catch both mechanically (a clause-by-clause cross-read, byte-identity checks on the load-bearing
enum and `required` list, and a three-file `git diff --name-only` assertion).
