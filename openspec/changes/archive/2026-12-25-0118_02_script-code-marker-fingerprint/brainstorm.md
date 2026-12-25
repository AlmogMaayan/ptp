## Decision

`scripts/ptp-stage-record.js write --kind code` computes the version 2 fingerprint itself, right before it writes the record.  It follows `skills/ptp-review-loop/references/code-marker-fingerprint.md` exactly, so the value stays the same.

The scoped `git diff` does not list the changed paths.  It takes two fixed path rules: the whole repository, minus the `stages/` folders.  The two listing commands use the same rules, so the diff covers exactly the listed paths.  This is still one call, its length never grows, and its bytes equal those of the long call.

## Alternatives

- Pass every path as an argument — rejected: with 606 paths Node failed with `ENAMETOOLONG` on Windows.
- Split the paths into batches and join the output — rejected: the bytes are equal only with default settings.  With git's `diff.orderFile` set, a probe gave different bytes.
- Pass the paths through a file — rejected: `git diff` has no `--pathspec-from-file`.

## Assumptions

- `footprint.contract` always lists `tasks.md`, `proposal.md` and `design.md`, even when one is missing — archived markers such as `2026-12-15-0103_01_plan-multiple-opus-recut-input/stages/code.json` list a missing `design.md`, and their digests match only that way.
- The `*` in `openspec/changes/*/stages/` is one folder name, so archived stage records stay in the footprint — the marker of `2026-12-19-0110_01_upgrade-openspec-2-compat` lists one.
- The exclusion works at any depth, because a workspace can sit below the git root (`skills/ptp-workspace/SKILL.md:63`) and a marker must never cover itself.
- The base branch is the local branch `master`, else the local branch `main` — `skills/ptp-branch-guard/SKILL.md`, *What counts as the base branch*.
- The repository is the one that holds the passed folder.
- `--update` keeps the recorded fingerprint, or its absence.  An update follows no new review, so a new value would vouch for code nobody reviewed.
- An untracked nested git repository makes the fingerprint uncomputable, because git lists it as a folder and a folder has no bytes to hash.
- Git settings that change diff text stay as the user has them.  Fixing them would change the version 2 bytes.
