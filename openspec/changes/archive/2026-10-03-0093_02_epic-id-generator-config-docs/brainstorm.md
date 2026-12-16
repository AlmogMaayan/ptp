# 0093_02 — `epic-id-generator` prose, registry and release

## Decision

Make every sentence that promises a remote claim conditional on `epic-id-generator: github`, add the key to the config registry, and release 0.27.0, changing no script.

`ptp-change-selector` §4 becomes the key's validity owner and says the allocator resolves the key itself, so producers run the same command under either value (`skills/ptp-change-selector/SKILL.md:172`).

The remote-uniqueness, claim-push and `--seed` sentences (`skills/ptp-change-selector/SKILL.md:189, 192, 194`) and the never-push carve-outs (`skills/ptp-deploy/SKILL.md:21`, `skills/ptp-backlog-run/SKILL.md:631, 871`, `README.md:297`) gain a `github` condition.

`skills/ptp-config/SKILL.md` gains entry 33 shaped like `tdd-plugin` (`:200-210`), with menu item, value subsection, error row, hard rule and the top-level clause of its merge-write step (`:853-855`).

`skills/ptp-workspace/SKILL.md:407-411` gains the owner row, and the README gains a key row and the 0.27.0 changelog row.

## Alternatives

- Only one viable direction for the prose: the epic decision (`openspec/changes/0093_00_epic-id-generator-config/brainstorm.md`) fixes the key, its default and the script-side gate, and this slice only documents them.

- Insert the key before `brainstorm.scout` so that entry stays last — rejected: the slice names entry 33, and the `config` spec's "as its last entry" clause is one phrase to amend (`openspec/specs/config/spec.md:1442-1443`).

## Assumptions

- The `change-selector` delta MODIFIES both requirements 0092_02 writes, its MODIFIED "Selector resolution and epic allocation scan the resolved workspace" and its ADDED "Epic allocation claims its number on the git remote" (`openspec/changes/0092_02_epic-allocation-from-remote/specs/change-selector/spec.md`).  The second exists in no main spec yet, so this change archives only after 0092_02.

- The `config` delta ADDS the key and MODIFIES the `brainstorm.scout` entry requirement to drop "as its last entry".

- Prose cites the script's behaviour, never its message strings, which 0093_01 owns (`scripts/ptp-allocate-epic.js:34, 325`).

- The 0.26.0 changelog row stays as written, because 0092_02's spec forbids editing existing rows (`openspec/changes/0092_02_epic-allocation-from-remote/specs/plugin-docs/spec.md`).

- No other file enumerates config keys or promises the claim: a grep for `epic claim`, `refs/ptp`, `--seed` and `one push outside` outside `openspec/` hits only the sites above.
