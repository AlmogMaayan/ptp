# Workspace segment in ptp branch names

## Why

`ptp-branch-guard` names every branch `ptp/<leaf>` and forbids a second slash
(`skills/ptp-branch-guard/SKILL.md:104-116`). Once one git repo holds several workspaces, two
workspaces can allocate the same change id `0275_01`, derive the same `ptp/0275_01_…`, and — because
the prep workflow **switches to** an existing branch rather than failing (`:116`) — the second
product's planning work silently lands on the first product's branch. The branch name carries no
workspace, so nothing downstream can tell the two apart either.

## What Changes

- **The `workspace` capability (owned by the `ptp-workspace` skill) gains the branch-name shape**:
  `ptp/<workspace-slug>/<leaf>` in a nested
  workspace, and the unchanged `ptp/<leaf>` at the git-root workspace, where `0060_01` returns the
  empty slug. Omitting the segment there is what keeps an existing single-product repo cutting
  byte-identical names. It also owns the git ref directory/file conflict rule, the workspace binding
  that keeps two equal slugs apart, and the posture for branches cut before this change. It owns the
  shape; other files reference it.
- **`ptp-branch-guard` keeps only leaf derivation.** Cases 1-4 produce a `<leaf>`
  (`<change-id>`, `epic-XXXX`, a ≤5-kebab-word summary); the shape invariant replaces the
  single-`ptp/`-segment constraint. Rules 4a/4b match their `openspec/changes/<id>/` prefix on paths
  re-expressed relative to the resolved workspace root, after the existing top-level / rename /
  unquote normalisation. Switching to an existing derived branch is kept — the slug segment and the
  recorded workspace are what make it safe again.
- **`ptp-branch-prep` refuses before it touches anything**: in one read-only preflight ahead of the
  stash it checks the ref conflict in both directions and compares the branch's recorded workspace,
  returning `onBranch: false` with a remedy, having stashed and switched nothing. It records
  `branch.<branch>.ptpWorkspace` on the branches it creates.
- **Consumers flip in this same slice** so no contradiction ships: `ptp-deploy` infers the change id
  from the branch's **final** segment and cuts a `deploy-fix-<id>` leaf; the branch-guard preamble
  paragraphs in `commands/`, `ptp-full`, and `ptp-full-apply` reference the shape instead of naming a
  literal; the `deploy`, `plan-multiple`, `prd-authoring`, and `review-brainstorm` specs are updated.

Config layering and the backlog board are out of scope.

## Context

Part of splitting `Introduce a ptp workspace-root concept so one git repo can hold several products, each with its own openspec folder, config, and backlog board` into slices `0060_01_workspace-root-resolver`, `0060_02_three-layer-config-merge`, `0060_03_config-command-workspace-target`, `0060_04_workspace-scoped-openspec-paths`, `0060_05_workspace-branch-segment`, `0060_06_workspace-scoped-backlog-board`. This slice depends on `0060_01_workspace-root-resolver` and `0060_04_workspace-scoped-openspec-paths`.
