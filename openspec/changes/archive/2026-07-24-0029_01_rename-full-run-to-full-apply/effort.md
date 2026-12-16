opus.high

This is a text-only rename of **every apply-phase "run" repo-wide** — the `full-run` token family
plus all apply-phase prose ("run phase", "plan-then-run", "Phase B — run", "run-convergence gate") —
to `full-apply` / "apply phase", plus a two-field version bump. No code logic, state, concurrency, or
security surface. What pushes it to `opus` is the blast radius and the precision the rename demands:
it is cross-cutting (three file renames plus identifier/prose edits across 16 active files — README,
2 agents, ~4 commands, ~8 skills) and it touches four OpenSpec spec capabilities (workflow-packaging,
codex-mode, review-loop, run-at-model) through nine MODIFIED requirement deltas. The core difficulty
is **discrimination, not mechanics**, and the widened scope sharpens it: the implementer must replace
the specific identifier tokens (`/ptp:full-run`, `ptp-full-run`, `ptp:ptp-full-run`,
`workflows/ptp-full-run.js`) **and** the enumerated apply-phase phrases, while leaving 813 generic
uses of the verb "run" untouched — including several near-miss traps the widened lens surfaces: the
execution-instance "the whole run" / "launch the run workflow" phrasing *inside the very file being
renamed* (`ptp-full-apply`), `ptp-archive-force`'s "Dry-run phase", and the `run-at-model` /
`ptp-run-at-model` / `ptp-branch-prep` names. A blind global replace would silently corrupt the
plugin. `high` effort covers the careful per-token, per-phrase, per-file work and the final
zero-match verification greps (identifier + residual-prose); the task shapes are fully specified in
tasks.md, so `xhigh` is not warranted. Rounded up from `sonnet` to `opus` for the multi-spec-capability
blast radius and the in-scope/out-of-scope judgment the user explicitly flagged when widening the scope.
