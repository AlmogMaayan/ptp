sonnet.high

The implementation is plugin documentation/skill wiring, not executable code: one command-file
restructure (`commands/apply.md`), one spec delta, a README line, and a lockstep patch bump in two
manifests. Sonnet handles plugin-prose edits well, so the model dial sits at sonnet rather than opus —
there is no concurrency, security, or data-integrity surface and no algorithmic subtlety.

Effort is high (not medium) because the apply.md rewrite carries real, easy-to-get-subtly-wrong judgment:
it must move the per-task TDD loop, re-validation, and final verification into the subagent's
responsibility while textually preserving every existing discipline rule (one-task-at-a-time, `[x]` only
after verified, never archive/commit, bounce to `/ptp:plan`), keep selector resolution + branch guard in
the outer session (a subagent that tries to cut a branch breaks), and correctly express the per-change
sequential subagent loop with the opus.high default for missing/unparseable effort.md — matching
ptp-full-run exactly. Omitting or weakening any of those rules during the edit would regress behavior, so
the extra deliberation is warranted. Straddling sonnet.medium/sonnet.high, rounded up to high for the
discipline-preservation risk.
