sonnet.medium

The implementation edits exactly one read-only markdown prompt file (commands/status.md) plus its
co-located spec delta — no code, no runtime, no tests, and no cross-file regression surface (this
command has no backing skill and no other command depends on it). The work is bounded prompt
authoring: encode a seven-row step→signal derivation table, fold the openspec validate result into
the plan cell, render two review rows tolerantly (never error on a missing marker), preserve the
existing ptp-change-selector loop and recommendation ladder, and keep the read-only Hard rules
intact. That is real but contained judgment — sonnet is sufficient; medium effort because the
tolerant-rendering and validate-fed-plan-signal edge cases must be stated precisely and the read-only
invariant must not regress. Not high — single self-contained file, no concurrency, security, or
data-integrity surface; not low — the derivation logic and edge-case wording need care.
