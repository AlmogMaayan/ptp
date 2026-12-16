# Design: 0093_01_epic-allocate-generator-gate

## Interfaces

The CLI and its exit codes stay as 0092_01's `design.md` states them.  This is the full contract under each value, for 0093_02's prose to cite.

| Case | Exit | stdout | stderr | git |
|---|---|---|---|---|
| Usage error | 2 | empty | usage + reason | none |
| No `openspec/` under `<root>` | 1 | empty | `ptp-allocate-epic: no openspec/ directory under <root>` | none |
| `self` | 0 | local max + 1, 4 digits | empty | none spawned |
| `self`, next above 9999 | 1 | empty | `ptp-allocate-epic: the next epic number <n> is above 9999` | none |
| `self` with `--seed` | 1 | empty | `ptp-allocate-epic: --seed needs epic-id-generator set to github, and it resolves to self (<layer>)` | none |
| `github` | as 0092_01 | as 0092_01 | as 0092_01, the no-remote notice included | as 0092_01 |

`<layer>` is the label `resolveConfigKey` returns: `default`, `global`, `project` or `workspace`.

The module adds the export `resolveGenerator(root)`, returning `{ value, layer }`.  `allocate(options)` keeps its options and its result shape.

## Decisions

- Order inside `allocate`: the `openspec/` check, then `resolveGenerator`, then the branch.  Under `github`, `readState` runs as today and repeats the cheap `openspec/` check.  Usage parsing in `main` still comes before all of it.
- The layers come from `configLayers({ cwd: root, workspaceRoot: root })`.  A bare call would follow `process.cwd()` (`scripts/ptp-resolve-workspace.js:190-212`), and producers run the script from anywhere.
- The normalizer returns the value only for the exact strings `self` and `github`, else `REJECT`.  A non-string, a different case or padding is invalid.  Nothing is logged for an invalid layer.
- Under `self` the slug, the namespace and `git rev-parse` are skipped, because only a claim needs them.  So `self` also works when `<root>` is outside any git repository.

## Spec delta shape

`epic-allocation` exists only in unarchived `0092_01_epic-allocate-script`, not in `openspec/specs/`.  The delta ADDs one requirement for the key.  It MODIFIES the read, claim, remote-choice, seed and self-test requirements, each reproduced in full under its exact 0092_01 header.  The non-interactive requirement is untouched, because it holds vacuously when no git runs.

This archives correctly only after 0092_01 has created `openspec/specs/epic-allocation/spec.md`.  The planner proved it on a scratch copy: archiving 0092_01 and then this change succeeded.  Folding the key into 0092_01's text instead was rejected, because 0092_01 is already applied and reviewed.

## Self-test

`runSelfTest` creates an empty home and adds `PTP_HOME_DIR` to the saved and restored variables.  The CLI children inherit it through `process.env`.  `makeFixture` writes `{"epic-id-generator":"github"}` to `<ws>/.claude/ptp/config.json` by default.  A `generator` option writes another value, and `null` writes no file.

A case that needs a global layer points `PTP_HOME_DIR` at its own home, then restores the run's empty home in a `finally`.  The no-spawn assertions use the existing `spawnRecorder`.
