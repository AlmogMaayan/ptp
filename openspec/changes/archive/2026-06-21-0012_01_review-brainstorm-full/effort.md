opus.high

The implementation is a small set of files (one new skill markdown, one thin command markdown, a
README registration in four places, two one-line manifest bumps, and one spec delta extending an
existing capability), but the hardest task is not mechanical: the `ptp-review-brainstorm-full` skill
must author a load-bearing dual-reviewer contract correctly the first time, and that contract sits at
the intersection of three existing pieces it must compose without contradicting any of them. It has
to (1) reuse the `-full` family's orchestration shape and vocabulary (two phases,
Phase-1-gates-Phase-2, `ptp-codex-mode` gating, `ptp-run-at-model` at `opus.high`, the mode-skip
terminal state) from `review-plan-full`/`review-full`, while (2) deliberately DROPPING those
siblings' defining inline-fix loop and iteration cap — and stating that omission explicitly so a
maintainer does not "restore" loop machinery — because (3) it must stay consistent with the shipped
report-only `/ptp:review-brainstorm` (compose its rubric, never re-author it, never hand-edit the
brainstorm), and (4) retarget the `codex-review-plan` closed-book mechanics to the brainstorm minus
the `openspec validate` step. The combined-verdict vocabulary (`BOTH REVIEWERS PASS` vs the family's
`BOTH PHASES DONE`, plus the reused mode-skip state and the single non-pass `REVIEW FINDINGS` label)
is a judgment call that must read consistently against four sibling commands and a freshly synced
capability spec. These are interacting documentation-consistency constraints with real judgment about
where each boundary sits, which rounds the recommendation up to `opus.high` — matching the sibling
`0011_01` brainstorm-gate slice and the `-full` orchestrators' own `opus.high` posture — rather than
`sonnet.high`.
