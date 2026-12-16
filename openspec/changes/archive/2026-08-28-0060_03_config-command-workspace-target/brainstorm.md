# Brainstorm — 0060_03_config-command-workspace-target

## Decision

Add a **third target** to `/ptp:config`'s step-1 menu — **Workspace**, at
`<workspace-root>/.claude/ptp/config.json` — resolved through the slice-01 `ptp-workspace` skill,
while **Project** keeps its own `git rev-parse --show-toplevel` resolution
(`skills/ptp-config/SKILL.md:195`). One rule governs whether the entry appears: it is offered **only
when the resolved workspace config path differs from the project target's path**. That single rule
settles both edge cases — a workspace root equal to the repo root, and running outside a git repository (where Project
already falls back to `<cwd>`, `SKILL.md:196-197`) — under the invariant **no two menu entries
resolve to the same file**.

Everything after step 1 is unchanged **by construction**: steps 2–6 operate on the resolved absolute
path, not on the target label, so the registry, the member step, the per-kind validation, the
parent-shape STOPs, the single-key merge-write, the idempotency no-op, and the report all apply
verbatim. The current-value read stays **target-file-only and strict** —
step 3 remains the sole place a malformed or wrong-shape file is diagnosed — and gains a
**display-only, forgiving** provenance line naming the layer whose value is effective at read time
whenever that layer is not the selected target.

## Alternatives

- Offer three entries always, marking the workspace one "same file as Project" when the roots
  coincide — rejected: two labels over one file invite the user to believe a value is
  workspace-scoped when it is repo-wide.
- Replace Project with Workspace — rejected: slice 02 keeps the repo-root layer, and the writer's
  target set must stay a subset of what the reader reads.
- Make step 3's authoritative read resolve all three layers — rejected: it would move the STOP off
  the file about to be written; the forgiving provenance line covers the need without it.
- Make `telemetry.root` workspace-relative under the workspace target — rejected: it is validated
  strictly below the **repository** root (`SKILL.md:417`, `:716-720`) and stays repo-relative.

## Assumptions

- `ptp-workspace` (slice 01) yields an absolute workspace root or an explicit "none"; "none" or a
  resolver failure means **no workspace entry**, noted, never a STOP — the editor is strict about
  writes, not about menu construction.
- Slice 02's precedence is global, then repo root, then workspace root; the provenance line consumes
  that order rather than restating the merge.
- Outside a git repo the resolver yields nothing distinct from the Project fallback, so no separate
  rule is needed.
