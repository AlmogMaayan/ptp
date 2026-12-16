opus.high

Prompt-markdown and spec-delta work — no runtime code or tests — but with a wide, regression-sensitive
wiring surface and a contract that must stay consistent across many files. The marker write lands in the
shared `ptp-review-loop` skill's two terminal-state sections, which four `-loop` commands and two `-full`
orchestrators all drive, so the edit must be strictly additive and must NOT disturb the existing
`code`/`artifact`/`brainstorm` kind behavior, the iteration cap, or the no-persist-loop-state rule (the
durable marker is a deliberate exception that must be carved out without weakening that rule). The
combined dual-reviewer outcome rule (reviewers = union of phases that ran, terminalState = last phase that
ran) must be encoded identically in the two `-full` skills and mirrored in the spec scenario. The marker
schema, file naming, and `reviews/` placement must agree across the skill, seven command docs,
`status.md`, and two spec deltas, and the read-only invariants (the two audit commands stamp nothing;
status reads but never writes) must be preserved verbatim. One spec delta MODIFIES a requirement that
`0014_01` ADDs, so the cross-slice dependency and shipping order must be stated precisely. opus for the
cross-cutting consistency and regression sensitivity across the shared skill and ~10 files; high effort
because a missed wiring site or a non-additive loop edit silently breaks the contract. Not xhigh — there
is no concurrency, security, or data-integrity surface, and no executable code.
