# Resolve a ptp workspace root so one repository can hold several products

## Why

Every ptp surface today assumes exactly one `openspec/`, sitting at the git root, so a repository
holding two products cannot say which product a run belongs to. Nothing can be scoped to a product
until "workspace root" is a defined, resolvable thing.

## What Changes

- **`skills/ptp-workspace/SKILL.md`** (new) becomes the single normative owner of what a workspace
  root is, how it is found, how `--workspace` overrides the search, and how the workspace slug is
  derived. Later slices reference it; none restates it — the pattern `ptp-change-selector` already
  sets. The owner is a skill, not a file under `openspec/`, because `.gitignore` excludes
  `/openspec/`, so a document there would neither ship nor be reviewed.
- **`scripts/ptp-resolve-workspace.js`** (new) is the derived executable surface: it walks up from the
  working directory to the nearest directory containing `openspec/`, stopping at the git repository
  root; `--workspace <path>` overrides the walk and is validated (must exist, must contain
  `openspec/`, must be at or below the git root). It prints one JSON object naming the workspace root,
  the git root, the relative path and the slug, and exits non-zero with a named failure code.
- **Back-compat:** an `openspec/` at the git root resolves the workspace root to the git root and
  yields the empty slug, so every existing single-product repository resolves exactly as it does now.
- **`scripts/ptp-skill-behavior-tests.js`** gains a third, content-agnostic pass over `tests/cli/*.json`
  command-case fixtures, and **`tests/cli/workspace-resolver.json`** (new) carries the resolver's cases
  so they actually execute. The repository keeps its one harness, extended only by adding a pass.
- **`skills/ptp-workspace/behavior-tests.md`** (new) pins the skill's rules to the resolver's behavior
  under the harness's existing fixture shape.
- **Spec deltas** under the new `workspace` capability and under `skill-behavior-tests`.
- **Out of scope, deliberately, so this slice contradicts nothing:** the three-layer config merge
  (`0060_02`), any openspec path re-anchoring (`0060_04`), any branch-name change (`0060_05`), any
  backlog change (`0060_06`). `telemetry.root` stays repo-relative, one telemetry store per repository.
  No existing skill, command, agent, workflow, or spec changes behavior.

## Context

Part of splitting `Introduce a ptp workspace-root concept so one git repo can hold several products,
each with its own openspec folder, config, and backlog board` into slices
`0060_01_workspace-root-resolver`, `0060_02_three-layer-config-merge`,
`0060_03_config-command-workspace-target`, `0060_04_workspace-scoped-openspec-paths`,
`0060_05_workspace-branch-segment`, `0060_06_workspace-scoped-backlog-board`. This slice has no
dependencies — it is the foundation the other five build on.
