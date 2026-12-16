sonnet.high

Eight Markdown protocol files, one small JavaScript workflow script, and a two-file version bump — no test
suite, no new architecture, and the resolved-value handoff mechanically mirrors an in-repo reference
implementation (`commands/prd-full.md` → `skills/ptp-prd-full/SKILL.md` from change `0030_02`). The tasks are
fully specified down to the exact conditions and file positions, so little open design judgment is left to
implementation; `sonnet` is sufficient and `opus` would buy nothing.

Effort is `high` rather than `medium` because the traps are ordering- and condition-shaped rather than
conceptual: the new precondition must slot in **after** the `codex.mode` guaranteed abort and **before**
selector/id resolution, the `plan-multiple` request-text handoff, branch-name derivation, and the branch
guard in three differently-shaped commands; the preflight must fire exactly once per invocation (a
per-slice/per-story placement would spam advisories); the workflow's two prompt conditions differ
(`fast && mdl === 'opus'` for apply, `fast` alone for review) and getting them equal would misinform a
sonnet apply agent; the `=== true` read is what preserves byte-identical behavior for old-shaped and resumed
launches; both workflow launch sites must be updated or the posture silently disappears on one path; and the
agent JSON schemas and convergence gates must be left untouched while editing the file that defines them.
The one executable edit also needs `node --check` and LF preservation. These reward careful per-edit
reasoning, which `high` encourages.
