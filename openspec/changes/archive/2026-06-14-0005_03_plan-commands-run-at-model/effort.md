opus.high

The implementation is a small set of files (two command markdown edits, one spec delta, two
one-line manifest bumps), but the hardest task is not mechanical: rewriting the execution model of
`commands/plan-multiple.md` requires getting the outer-session-vs-subagent split exactly right
(the "implementation already started" STOP and the branch guard must stay outer so a guaranteed
abort never spawns and the subagent never tries to launch the `ptp-branch-prep` Workflow) AND
correctly preserving the per-slice `ptp:plan` delegation as an inline Skill call rather than a
nested Agent/Workflow spawn. Getting that nesting reasoning subtly wrong silently breaks the
command, so it needs careful, interacting-constraint reasoning — opus-level judgment at high
effort. The work is cross-cutting against the `0005_01` run-at-model contract and a shared spec
capability, not a fully-specified mechanical edit, which is why this rounds up to `opus.high`
rather than `sonnet.high`.
