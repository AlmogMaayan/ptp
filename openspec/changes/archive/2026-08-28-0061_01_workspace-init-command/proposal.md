# Declare the current directory a ptp workspace with `/ptp:workspace-init`

## Why

`ptp-workspace` resolves a workspace root, but nothing creates one: a second product in a repository
becomes a workspace only by hand-running the OpenSpec CLI and guessing what else ptp expects. One
no-argument command should make the current directory resolvable.

## What Changes

- **`skills/ptp-workspace-init/SKILL.md`** (new) owns every creation rule: run
  `npx -y openspec init --tools none .` in the current directory, seed `<cwd>/.claude/ptp/config.json`
  with `{}` only when that file is absent, and the ordered preflight gates that refuse instead.
- **`commands/workspace-init.md`** (new) is the thin, no-argument front door, and
  **`skills/ptp/SKILL.md`** gains its router row.
- **Guard-exempt.** `ptp-branch-guard`'s step 3 needs an already-resolved workspace root, which is
  precisely what this command lacks; the exemption is recorded in that skill as the single source of
  truth, as a prose entry in its membership section rather than a table row, which that file has
  none of. The command still wraps through `ptp-run-at-model`, at **`haiku.low`** — the second
  `haiku` site, which falsifies that skill's "the only `haiku` site" audit row and rewrites it.
- **`skills/ptp-workspace/SKILL.md`** gains one boundary paragraph naming the creating surface and one
  **command-scoped** exemption covering all three departures from its own rules: this command
  continues on `no-workspace` rather than STOPping, resolves a second time after creation, and makes
  that second resolution inside the spawned `ptp-run-at-model` run — which no parent could hand it,
  the root not existing until this command creates it. Every resolution rule stays there; every
  creation rule lives in the new skill.
- **Terminal states.** `refused` for each preflight gate — any supplied argument (`--workspace` named
  as its own case), a non-directory `openspec` entry, an existing `openspec` directory, `no-git-root`.
  One `needs-human-action` case: the CLI failing mid-run. Ancestor-workspace and config-seed failure
  are warnings inside a `completed` run.
- **`skills/ptp-workspace-init/behavior-tests.md`** (new) pins the new skill's clauses under the
  existing harness, and `skills/ptp-workspace/behavior-tests.md` gains assertions for the boundary
  paragraph.
- **Spec delta:** a new **ADDED** `workspace-init` capability. No `MODIFIED` delta is written against
  `workspace`, which epic 0060 has not archived, so archive order stays free.
- **README** gains the command in its catalog and in the quick-reference card.

## Context

Depends on epic 0060, unarchived on this same branch. Landing 0060 first is recommended, not required.
