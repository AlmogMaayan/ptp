opus.high

The implementation is a small set of files (one new skill markdown, one thin command markdown, a
README registration in three places, two one-line manifest bumps, and one new capability spec
delta), but the hardest task is not mechanical: the `ptp-review-brainstorm` skill must author a
load-bearing review contract correctly the first time. It has to retarget — not copy —
`/ptp:review-plan`'s rubric to a different object (a pre-artifact brainstorm rather than
proposal/design/tasks/spec-deltas), get the brainstorm-locating precondition right (change-scoped
preferred, general fallback, mirroring `/ptp:plan`'s ordering, with the missing-file case correctly
classified Critical), and deliberately OMIT the `openspec validate` step that review-plan runs —
while stating that omission explicitly so a maintainer does not "restore" a validate call that would
error. The thin command must wire the same read-only / no-branch-guard / `ptp-run-at-model`-at-
`opus.high` posture as review-plan without drifting from the `commands/config.md` →
`skills/ptp-config` thin-command convention, and the README and spec delta must stay consistent with
the command and skill. These are interacting documentation-consistency constraints with real
judgment about where each boundary sits (review-brainstorm vs review-plan, command vs skill,
change-scoped vs general brainstorm), which rounds the recommendation up to `opus.high` — matching
the sibling `0007_01` (brainstorm) and `0008_01` (command + shared skill) slices in this repo that
adopted the same target for analogous high-judgment, shared-contract documentation work — rather
than `sonnet.high`.
