sonnet.medium

Two new files (command + skill) following well-established patterns from existing analogues
(`/ptp:full`/`ptp-full`, `/ptp:review-brainstorm-full`/`ptp-review-brainstorm-full`). Tasks are
clear and fully specified: copy the structural pattern, wire the two phases, add the brainstorm-gate,
write the spec delta. No state machines, no concurrency, no data-integrity concerns. Sonnet handles
pattern-following authoring well; medium effort because the wiring (branch guard ordering, nesting
caveat, codex.mode threading) requires reading and mirroring several existing files accurately.
