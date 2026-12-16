opus.medium

The work is prose-only across four markdown files: two new (`skills/ptp-telemetry-status/SKILL.md`,
`commands/telemetry-status.md`) and two modified (`skills/ptp-telemetry/SKILL.md`,
`commands/telemetry.md`). No code, no tests, no schema, no migration, no state, no concurrency, no
security surface, no runtime behavior of any kind. That caps the raw difficulty well below the
executional-risk rows.

The MODEL dial lands on opus for blast radius and contract subtlety rather than volume. The file being
carved up is the 3459-line single source of truth for every ptp telemetry write point — referenced by
`ptp-run-at-model`, `ptp-codex-mode`, `agents/ptp-apply.md`, `agents/ptp-review.md`,
`workflows/ptp-full-apply.js`, and two scripts, several of them *by section number*. The relocated
prose is the kind whose exact wording is load-bearing: the credential match verdict that must print
neither value, the "configured; delivery not verified" scoping that must not become a delivery claim,
the two credential states with deliberately different severities, and the single receiver-owned
self-heal qualification to an otherwise absolute read-only posture. A paraphrase that reads fine is a
silent contract change. On top of that this slice is the pattern-setter: eight sibling slices copy
whatever extraction shape lands here, so a sloppy stub convention or a renumbered heading propagates
nine times before anyone notices.

The EFFORT dial lands on `medium` via the step-4 `opus | medium` row — a broad-blast-radius opus
trigger whose `tasks.md` leaves no design judgment open, and which is none of the excluded
executional-risk categories (concurrency, invariants, security, auth, migration). `design.md` supplies
the verbatim text of all three pointer stubs, the exact before/after of the router's step 1, the two
one-line ownership repointings with the reason each is in scope, the full section outline of the new
skill, and the citation index; `tasks.md` names the file, the concrete edit, and the verification for
every step. The apply run is faithful transcription against an explicit map, not design. Per the
round-down trigger's *not-applied-twice* clause, the `opus | medium` row already carries that
condition, so its effort is taken as written and not lowered again to `low` — which would be wrong
here anyway, since the one genuinely non-mechanical judgment left (deciding, per relocated sentence,
whether a cross-reference becomes an intra-leaf reference or a citation into the monolith) still needs
real reasoning per edit.

The two real hazards are omission (methodology left behind in the monolith, so it exists twice and
drifts) and over-reach (touching the other six dispatch arms or a substrate section a concurrently
planned sibling owns). Tasks 3.4, 3.5, 5.4, 5.5, 6.3, and 6.7 catch both mechanically.
