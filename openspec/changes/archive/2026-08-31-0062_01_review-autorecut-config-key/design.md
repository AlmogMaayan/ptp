# Design — 0062_01_review-autorecut-config-key

## Decisions

**A new `boolean` registry kind, not a two-value `enum` like `codex.mode`.** Every existing on/off
key (`telemetry.mode`, `parallel.mode`) is an `enum` of the *strings* `"on"`/`"off"`, matched to a
mode name that reads naturally in prose. The request asks for a literal JSON boolean
(`true`/`false`), which is the more natural shape for a pure feature switch with no third value ever
anticipated, and keeps the resolver's forgiving-reader check a plain `typeof === 'boolean'` test
rather than a string-enum membership test. `kind: "boolean"` is added once to `ptp-config`'s registry
machinery (step 4 branch, step 3 malformed-parent row, step 6 error table, hard rules) and is written
to reuse for any future plain switch.

**Resolved in `ptp-full`, not a new shared skill.** The request's own point 2 asks: does
`/ptp:full-plan` need its own resolution site? `commands/full-plan.md`'s owning-skill declaration
already routes it to `ptp-full` (`skills/ptp-full/SKILL.md`'s front matter lists
"Owns command: /ptp:full-plan"), so a resolution section added to `ptp-full`'s existing *Precondition*
covers both commands with one read. No new skill file is justified for one boolean.

**Written as an integer, kept immutable in shape.** The value is a bare `true`/`false` JSON boolean —
not `"true"`/`"false"` strings — parallel to how `parallel.maxConcurrency` is written as a JSON
number rather than a numeric string.
