# Teach /ptp:config a third, workspace-root write target

## Why

`skills/ptp-config/SKILL.md:188` offers exactly two write targets, global and project, and resolves
the project path from `git rev-parse --show-toplevel` (`:195`). Once one repository holds several
products, the reader gains a workspace-root layer (slice `0060_02`) that the writer cannot reach, so
the only way to set a workspace-scoped value is a hand edit — the thing this editor exists to
replace.

## What Changes

- **`skills/ptp-config/SKILL.md` step 1** — a third target, **Workspace**, at
  `<workspace-root>/.claude/ptp/config.json`, whose root comes from the slice-01 `ptp-workspace`
  skill; Project keeps its own `rev-parse` resolution and its `<cwd>` fallback unchanged. The entry
  is offered only when the resolver yields a root whose config path differs from the project
  target's — no root, no comparison — which settles an unresolved workspace, no git repo, and equal
  roots under one invariant: no two menu entries resolve to the same file. An omission is noted,
  never a STOP.
- **Step 3** — the authoritative `Current value` stays read from the **selected target file alone**,
  keeping step 3 the sole place a malformed or wrong-shape file ends the command, and gains a
  **display-only, forgiving** provenance line naming the layer that is effective at read time when
  that layer is not the target. Step 5's idempotency keeps comparing the **target file's** stored
  value, never the effective one.
- **Everything else is unchanged by construction** — steps 2, 2b, 4, 5 and 6 run on the resolved
  path, not the target label. Two clauses are corrected for a third target rather than extended:
  `telemetry.root` stays **repository**-relative under every target (`:417`, `:716-720`), and the
  `backlog.statusOptions` collision check stays single-layer over the **selected** target file under
  all three targets (`:565-566`).
- **One sentence each, no overlap.** Two sentences in `skills/ptp-config/SKILL.md` go stale once a
  third layer exists, and they have **different** owners. `:202-203`'s "These are the same two files
  …" is `0060_02`'s: a reader cross-reference stating a layer **count**, pointing at the `ptp-deploy`
  enumeration `0060_02`'s own sweep deletes — that slice breaks it, so that slice repairs it. `:565-566`'s
  "Do not read the other config layer." (the sentence spans both lines; the phrase sits on `:566`) is
  **this slice's**: it names no layer path and no precedence, so `0060_02`'s sole-owner rule does not
  reach it, and it is a rule of the **editor's** collision check whose paragraph task 1.7 rewrites
  regardless. One owner, one edit each; `0060_02` records the same split from its side.
- **`commands/config.md`** — its `description` names the third target; the ordinary Arguments/Owner/
  Report shape the budget checker enforces is untouched.
- **`config` spec** — one MODIFIED requirement (the target enumeration) plus three ADDED.
- **Deliberately not touched — two pre-existing `config`-spec drifts, restated as found.** (1) The
  MODIFIED requirement's stale "sixteen parameters … `backlog.mcpServer`" enumeration, contradicted
  both by *backlog.\* value selection* (`openspec/specs/config/spec.md:589-591` bars any parameter
  naming a transport server) and by `skills/ptp-config/SKILL.md:175` ("fifteen entries"). (2) Its
  closing scenario compares a hard-rules list in `commands/config.md` that cannot exist —
  `scripts/check-prompt-budgets.js:40` fixes an ordinary command to `Arguments`/`Owner`/`Report` and
  `:486` flags any other shape. Both predate this slice; fixing either is a separate drift change.
  The reader, openspec paths, branch names and the backlog board are out of scope.

## Context

Part of splitting `Introduce a ptp workspace-root concept so one git repo can hold several products, each with its own openspec folder, config, and backlog board` into slices `0060_01_workspace-root-resolver`, `0060_02_three-layer-config-merge`, `0060_03_config-command-workspace-target`, `0060_04_workspace-scoped-openspec-paths`, `0060_05_workspace-branch-segment`, `0060_06_workspace-scoped-backlog-board`. This slice depends on `0060_02_three-layer-config-merge`.
