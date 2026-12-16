opus.high

Resolved main agent is `claude` (`roles.main` unset → default), so the standard model/effort vocabulary
applies. 43 checkboxes across 23 prompt files, 6 live capability specs, and 6 spec-delta files (>30 tasks
and >3 deltas both fire) with cross-surface reach spanning `agents/`, `commands/`, `skills/`, and
`openspec/specs/` — broad blast radius puts the model dial at opus. `tasks.md` names every file, every
concrete edit, and a grep-level verification per group, which would ordinarily round the effort dial down
to `opus.medium`; the round-down is withheld under the executional-risk carve-out, because the risk here
is getting a correctly-decided edit subtly wrong rather than deciding wrongly. Two invariants carry that
risk: the marker directory's self-exclusion from all three fingerprint digests (breaking it makes the code
marker unable to ever match itself) and the same-directory guarantee behind the atomic temp-then-replace
write — plus the guarded `openspec/prds/reviews/` substring, which any unguarded global substitution
silently corrupts into a weakened prohibition.
