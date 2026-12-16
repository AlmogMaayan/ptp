# 0093_01 — epic allocator reads `epic-id-generator`

## Decision

`scripts/ptp-allocate-epic.js` resolves the top-level key `epic-id-generator` (`self` default, `github`) itself, right after its `openspec/` check (`scripts/ptp-allocate-epic.js:226`).  It uses `configLayers({ cwd: root, workspaceRoot: root })` and `resolveConfigKey` with an exact-match normalizer, as `scripts/ptp-resolve-scout-gate.js:29-31,70` does.  Those helpers are already exported (`scripts/ptp-resolve-workspace.js:576-581`).

Under `self` the script spawns no git process at all.  It prints `scanLocal` max + 1 (`scripts/ptp-allocate-epic.js:144-155`) with an empty stderr, and `--seed` STOPs naming the key.  Under `github` the 0092 path runs unchanged (`scripts/ptp-allocate-epic.js:321-358`).

The epic decision capsule (`openspec/changes/0093_00_epic-id-generator-config/brainstorm.md`) settled the key, its values, its default and its layering.  This slice only fixes the script's exact contract.

## Alternatives

- Under `self`, still run `git rev-parse` to check the workspace sits in a repository — rejected: the slug and namespace only matter to a claim.  The pre-0092 local scan needed no git, and zero spawns is a stronger, testable promise.
- Warn on stderr when a layer holds an invalid value — rejected: the epic decision says nothing STOPs, the `self` contract is an empty stderr, and the scout gate skips silently too (`scripts/ptp-resolve-scout-gate.js:29-31`).
- Delta as ADDED only, leaving 0092_01's requirements unconditional — rejected: their unconditional `ls-remote`, push and notice SHALLs would contradict `self`.

## Assumptions

- The normalizer is case-sensitive and does not trim, like `scoutNormalizer` (`scripts/ptp-resolve-scout-gate.js:29-31`).  So `"GitHub"` is invalid.
- The `--seed` STOP outranks nothing earlier: usage errors (exit 2) and the no-`openspec/` STOP come first (`scripts/ptp-allocate-epic.js:225-226`, `:384`).
- The self-test isolates the global layer with `PTP_HOME_DIR`, which `homeDir()` honours (`scripts/ptp-resolve-workspace.js:145-147`).  The variable rides `process.env` into the CLI children (`scripts/ptp-allocate-epic.js:417-418`).
- `epic-allocation` is not in `openspec/specs/` yet, so the MODIFIED blocks copy 0092_01's requirement headers verbatim, and this change archives after 0092_01.
- Until 0093_02 lands, §4 still describes an unconditional claim (`skills/ptp-change-selector/SKILL.md:172,191`).  The two slices ship together in 0.27.0.
