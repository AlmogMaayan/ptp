opus.medium

**Model — opus.** Two opus triggers fire. Blast radius: five files across three layers (a new skill, a
new command, the telemetry substrate skill, the router command, and the engine script's header) plus
five spec-requirement deltas, coordinated with eight sibling slices editing the same two files
concurrently. Contract subtlety: the material being moved is the repo's densest invariant set — the
wrapper-exclusion key that must never be `tool_class`, the banned `wall − Σllm − Σtool` subtraction,
the never-`0`-always-`absent` rule, the two-places-only single-source rules — and the failure mode of
a 630-line prose relocation is a silently dropped caveat, which reads as a clean diff. Sonnet would
plausibly "improve" wording it was asked to move byte-for-byte.

**Effort — medium, by the round-down trigger.** `tasks.md` leaves no design judgment open: every task
names the file, quotes the exact replacement text (the frontmatter, the purpose and citation-convention
header, the forwarding stub, the pointer bullet, the whole new command file, the script header hunk),
and gives the concrete verification command with its expected output. The relocation itself is
specified as a mechanical `sed` extraction plus a `diff` against a closed list of four permitted
differences. The implementer transcribes decisions rather than making them, so the extra deliberation
`high` buys has nothing to attach to. The round-down trigger's exclusions do not apply: this change has
no concurrency, no locking, no security or auth surface, no data migration, and no schema change —
`scripts/ptp-telemetry-analyze.js` gains no logic edit at all, and the store is never written.
