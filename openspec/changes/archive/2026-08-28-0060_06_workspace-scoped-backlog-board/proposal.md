# Give each workspace its own backlog board

## Why

The board is repo-wide only because its configuration is found from `git rev-parse --show-toplevel`
(`skills/ptp-config/SKILL.md:195`), so a second product in the same repo cannot get its own backlog
without editing the shared repo-level config. A long autonomous `/ptp:backlog-run` also reconciles a
board against local change folders, which would silently cross workspaces once those folders move.

## What Changes

- **`skills/ptp-github-projects-gh/SKILL.md`** — both forgiving layered readers (`:83-98`, `:130-140`)
  resolve `backlog.*` through the `ptp-workspace` layer contract slice 02 owns. Removing their layer
  walk is **slice 02's own task 2.2**, asserted here as a dependency and not performed by this slice,
  which restates neither that layer list nor its precedence and adds only the per-key and per-status
  granularity it owns. The four load-bearing
  properties at `:115-124` and the per-status consequences at `:158-183` survive the added layer
  unchanged; the retired `backlog.mcpServer` is read by no layer; no configuration key is added,
  board identity staying owner-login plus project-number. The completeness verdict stays evaluated
  once, now on the workspace-merged resolution, and the preflight memo key stays the resolved board
  identity with no workspace component. Board *resolution* is rooted at the workspace **root path** and
  what it resolves to stays owner-login plus project-number, so nothing keys on the slug; this slice
  states normatively that it does **not** own the slug-collision concern
  `0060_01` left open and names the slug-keyed branch-naming capability (slice 05) as its owner.
- **`skills/ptp-backlog/SKILL.md`** — the store is one board per **workspace root** (`:54-55`), and the
  change-prefix set, the `runBaseline` snapshot, and the reconciliation diff are all anchored at one
  resolved workspace root (`:188`, `references/recovery-and-reconciliation.md:21-33`). No schema field
  is added and the version marker stays `1`.
- **`skills/ptp-backlog-run/SKILL.md`** — the workspace root is bound **once**, inside precondition 3,
  adding no step and no fourth aborting precondition, and held fixed for the whole invocation across
  every recomputed read, write, snapshot and inline `ptp-full`. It is named in the pre-run
  announcement's preamble; the announcement's six items are unchanged.
- **`skills/ptp-backlog-continue/SKILL.md`** — the change-folder lookup (`:232`) is anchored at the
  invocation's resolved workspace root, and a candidate whose every prefix is absent there is
  disclosed with that root named, without refusing and without asserting a mismatch.
- **`README.md`** — one sentence in §Epic backlog that the board resolves per workspace root; the
  `backlog.*` configuration table rows stay slice 02's.
- **Spec deltas** under `github-projects-gh`, `backlog`, `backlog-run`, `backlog-continue`.
- **Out of scope, consumed from lower slices:** the config layer mechanics and the resolver itself
  (slice 02), the `openspec/…` path anchor and agent plumbing that slice 04 adds to the `workspace`
  capability `ptp-workspace` owns, the interactive editor (slice 03), branch naming (slice 05).

## Context

Part of splitting `Introduce a ptp workspace-root concept so one git repo can hold several products,
each with its own openspec folder, config, and backlog board` into slices
`0060_01_workspace-root-resolver`, `0060_02_three-layer-config-merge`,
`0060_03_config-command-workspace-target`, `0060_04_workspace-scoped-openspec-paths`,
`0060_05_workspace-branch-segment`, `0060_06_workspace-scoped-backlog-board`. This slice depends on
`0060_02_three-layer-config-merge` and `0060_04_workspace-scoped-openspec-paths`.
