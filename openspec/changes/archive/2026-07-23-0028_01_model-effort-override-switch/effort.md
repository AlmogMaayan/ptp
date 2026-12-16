sonnet.medium

This is a markdown-only prompt-contract change across four files: one new section in
`skills/ptp-run-at-model/SKILL.md`, a short parse-and-strip addition to `commands/brainstorm.md`, an
outer-session parse-and-strip addition to `commands/prd.md`'s Branch safety section (which owns the prd
parsing because it derives the branch name from `$ARGUMENTS` before invoking `ptp-prd`), and a
consume-the-resolved-target update to `skills/ptp-prd/SKILL.md`.
There is no code to write, no state machine, no concurrency, and no security-sensitive surface — each
task is a well-scoped textual edit whose shape is fully specified by tasks.md and the spec deltas.
`sonnet` is sufficient capability for prose edits of this kind; `medium` effort accounts for the one
piece of non-obvious wiring worth getting right — the strip-before-use ordering relative to each
command's own change-id/selector grammar, and the "invalid token aborts before branch-guard/allocation
work" ordering — both spelled out explicitly in tasks.md and design.md, so no deep independent
reasoning is required, just careful adherence to the documented order.
