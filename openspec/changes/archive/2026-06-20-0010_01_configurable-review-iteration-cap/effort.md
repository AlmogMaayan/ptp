sonnet.high

The implementation is markdown-only and small in surface (one resolver subsection plus a state-table
row, a hard rule, and a frontmatter line in `skills/ptp-review-loop/SKILL.md`, and verbiage edits to
four loop command files), and the hard design judgment was already settled in the brainstorm and
design: mirror `ptp-codex-mode`'s layered-read + forgiving-reader posture exactly, with the single
deliberate difference being a positive-integer validity test instead of an enum. There is no
compiled code, no test suite, and no novel mechanism to invent — the canonical pattern to copy is
sitting in `skills/ptp-codex-mode/SKILL.md`, so the apply step is disciplined transcription against a
known template plus a forgiving-reader contract that must be stated precisely (never throw, never
STOP; invalid → default 5). The non-mechanical risks are real but bounded: keeping the
"never throw, never STOP" posture and the positive-integer-or-default rule exactly faithful to the
codex.mode precedent, holding the slice boundary (do not touch `skills/ptp-config` or
`commands/config.md`), and scrubbing every "fixed at 5 / not configurable" remnant across five files
so the docs do not contradict each other. That is careful editing against an explicit template
rather than interacting-constraint architecture, which lands at `sonnet.high` — high effort for the
faithfulness and consistency demands, but not the `opus` tier reserved for shared-contract reasoning
invented from scratch (e.g. the sibling `0008_01` skill whose contract slice 02 inherited verbatim;
here slice 02 only adds an editor entry and does not inherit a freshly-designed algorithm).
