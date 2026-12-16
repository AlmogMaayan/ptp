sonnet.high

Documentation-only change across three Markdown protocol files plus a two-file version bump and a
README row — no executable code, no tests. Model is `sonnet`: the work is well-scoped, fully specified,
and mechanically mirrors proven reference implementations (`commands/prd.md`, the `0028_01` change, and
the structurally-analogous sibling slice `0030_01`), leaving little open design judgment. Effort is
`high` rather than `medium` because the traps are subtle: the `model:` parse must slot into the
outer-session precondition list at exactly the right position for an **epic-selector** command (after
the `codex.mode` guaranteed-abort, before the selector resolve/project step and the branch guard) so an
invalid token STOPs before any branch is cut or selector is resolved; the one resolved target must be
reused uniformly for every epic in the multi-epic loop; and the edits must reference — never restate —
the single-sourced grammar in `ptp-run-at-model`. These reward careful, step-by-step reasoning per edit,
which `high` encourages.
