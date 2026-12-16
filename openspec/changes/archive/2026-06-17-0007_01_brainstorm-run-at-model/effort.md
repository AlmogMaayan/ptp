opus.high

The implementation is a small set of files (two command markdown edits, one SKILL documentation-table
edit, one spec delta, two one-line manifest bumps), but the hardest task is not purely mechanical:
wrapping each brainstorm command in `ptp-run-at-model` requires getting the outer-session-vs-subagent
split exactly right (the branch guard — and, for `brainstorm`, the step-1 id allocation — must stay
outer so the subagent never tries to launch the `ptp-branch-prep` Workflow, and `brainstorm-only` must
stay epic-less with the guard as its only outer precondition) AND correctly rewriting each command's
interactive AskUserQuestion clarifying-question step into autonomous-assumption mode. That rewrite is
the load-bearing, non-interactive-constraint subtlety: leaving any "ask clarifying questions"
instruction inside the wrapped steps would hang or silently drop work in the non-interactive subagent.
This is interacting-constraint reasoning against the `0005_01` run-at-model contract and a shared spec
capability, not a fully-specified mechanical edit, which is why it rounds up to `opus.high` rather than
`sonnet.high` — matching the sibling `0005_03` plan slice, which adopted the same skill at the same
target for the analogous high-judgment commands.
