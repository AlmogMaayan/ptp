## Decision

Ship epic 0103 as release `0.40.0` with three small text edits and no behavior change.

The `/ptp:full` and `/ptp:full-plan` cells (`README.md:210-211`) gain one clause each.  The clause says a slice whose `effort.md` explicitly rates it `opus` is then offered one best-effort re-cut aimed at sonnet-rated children, and a declined attempt is a no-op.

One `0.40.0` row goes directly above the `0.39.0` row (`README.md:393`).  It summarizes the whole epic as the container brainstorm decided it, tagged `0103_01–0103_05`.

Both manifests move from `0.39.0` to `0.40.0` (`.claude-plugin/plugin.json:4`, `.claude-plugin/marketplace.json:11`), as project `CLAUDE.md` requires on every change.

The exact README text is fixed in `design.md`, so the apply step only transcribes it.

## Alternatives

- Let the apply agent write the README text from the epic brainstorm — rejected: the wording must match behavior shipped by four sibling slices, and leaving it open invites an overclaim.

- Tag each changelog clause with its own slice id, as the `0.8.0` row did — rejected: this slice cannot observe the siblings, so a range tag (`0092_01–0092_02` style) cannot misattribute a clause.

- Say "into sonnet-rated children" — rejected: the cut rule lets one child stay `opus` (`openspec/changes/0103_00_opus-recut-to-sonnet/brainstorm.md:12`), so "aimed at" is the accurate claim.

- No spec delta — rejected: every earlier release slice records its README and bump obligations in `plugin-docs` (`openspec/specs/plugin-docs/spec.md:915-931`), and `openspec validate --strict` needs a delta.

## Assumptions

- The live line numbers match the scope: the two rows are at `README.md:210-211` and the newest changelog row (`0.39.0`) is at `README.md:393`.

- No sibling slice edits `README.md` or either manifest, so this slice's diff to those files is exactly three added and two removed README lines plus one changed line per manifest.

- Slice `0103_03` creates `skills/ptp-full/references/opus-recut.md`, as the epic scope states.  The changelog row names it, and the apply step checks that the file exists.

- The README config table and `skills/ptp-config/SKILL.md` stay untouched, because the trigger reads no config key (`openspec/changes/0103_00_opus-recut-to-sonnet/brainstorm.md:9`).
