sonnet.high

Documentation-only change: one new section (plus one hard rule and a frontmatter clause) in
`skills/ptp-run-at-model/SKILL.md`, a short README section with a Quick-reference line and one
version-history row, and a two-file patch version bump. No executable code, no tests, and the work
mechanically mirrors a proven in-repo reference implementation — the "Optional caller-side `model:` override
token" section in the same file and the `0028_01` / `0030_01` / `0030_02` changes — so little open design
judgment is left to implementation. Model is therefore `sonnet` rather than `opus`.

Effort is `high` rather than `medium` because the traps are subtle and textual: the two-stage
detect-then-validate rule must refuse a lowercase-`fast:`-prefixed candidate while letting a non-lowercase
prefix fall through as absent (getting this backwards silently swallows typos); the preflight must be
inserted after target and role resolution but before the spawn, and must stay read-only and non-blocking with
a malformed settings file; all four announced outcomes must be present and must never claim ptp enabled fast
mode; and the generic caller obligation must be written without disturbing the `model:` token's narrower
enumerated list. Scope containment also matters — no `full`-family file may be touched, since slice `0031_02`
owns them.
