sonnet.high

Documentation-only change across three Markdown protocol files plus a two-file version bump and a
README row — no executable code, no tests. Model is `sonnet`: the work is well-scoped, fully specified,
and mechanically mirrors an existing, proven reference implementation (`commands/brainstorm.md` and the
`0028_01` change), leaving little open design judgment. Effort is `high` rather than `medium` because
the one real trap is subtle: the `model:` parse must slot into the outer-session precondition list at
exactly the right position (after the `codex.mode` guaranteed-abort, before change-id allocation and the
branch guard) so an invalid token STOPs before any branch is cut or `<desc>` is contaminated, and the
edits must reference — never restate — the single-sourced grammar in `ptp-run-at-model`. Both pitfalls
reward careful, step-by-step reasoning per edit, which `high` encourages.
