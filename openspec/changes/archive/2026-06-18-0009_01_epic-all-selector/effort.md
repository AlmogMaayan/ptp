sonnet.medium

This change is a small, tightly-scoped docs/grammar edit to a single shared markdown file
(`skills/ptp-change-selector/SKILL.md`): add one §2 grammar-table row, one §2 classification rule
plus a reserved-token note, and one §3 resolution switch case plus a one-line consumer note. There is
no source code, no executable test suite, and no interacting multi-component contract to get right the
first time — unlike the sibling 0008_01 slice (which authored a load-bearing resolution + degradation
contract inherited verbatim by a downstream slice and rounded up to `opus.high`), this slice's
semantics are fully pinned by reuse: `epic:all` returns exactly the empty default's already-specified
"all active changes" set in the already-specified `(epic, story)`-then-legacy order. The one
non-mechanical judgement — placing the new rule/row ahead of the generic `epic:XXXX` rule so "first
match wins" classifies it correctly — is explicitly spelled out in the tasks and spec scenarios, so
it is careful editing rather than novel design. The tasks are sequential, additive, and verifiable by
contract review plus `openspec validate --strict`. That places it solidly at medium effort on a
capable mid-tier model; `sonnet.medium` rather than `sonnet.low` because the ordering/priority
invariant and the reserved-`all` boundary are correctness-sensitive and must be matched exactly to
the spec scenarios, so the apply agent should reason about classification edge cases before editing.
