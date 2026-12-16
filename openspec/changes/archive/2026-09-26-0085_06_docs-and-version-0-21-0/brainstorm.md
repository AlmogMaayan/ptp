# Brainstorm — 0085_06_docs-and-version-0-21-0

## Problem

After slices 0085_01 to 0085_05, the telemetry commands, skills, scripts and config keys are gone.  `README.md` still documents all of them, and the plugin version still reads 0.20.0.

This slice makes the README describe the finished removal and cuts the epic's one release.

## Decision

Delete the telemetry text from the README forward-looking sections, bump both manifests to 0.21.0, and add one changelog row.

The README places, read from the file now:

- Prerequisites: the line "**Node** is needed only for the bundled telemetry receiver." (line 17).
- Configuration example: the `"telemetry": {...}` line (line 57).
- Key reference: the four `telemetry.*` rows (lines 96-99).
- The whole `## Telemetry` section and its trailing `---` rule (lines 309-337).
- Skills list: the eight `ptp-telemetry*` names (line 342).
- Quick-reference card: the two-line `Telemetry (telemetry.mode = on)` group (lines 396-397).

The spec side is a `plugin-docs` delta.  It REMOVES the five telemetry README requirements and ADDS two: the README documents no telemetry surface, and the 0.21.0 lockstep bump.

## Alternatives

- **Reword the Node line** to say Node runs the bundled scripts.  Rejected.  The OpenSpec CLI row already installs through `npm`, so Node is implied.  A new claim is out of this slice's scope.
- **Edit historical changelog rows** (0.2.5 to 0.20.0) that mention telemetry.  Rejected.  The changelog is append-only history, as every earlier bump requirement in `plugin-docs` states.
- **Bump per slice.**  Rejected.  The epic ships as one PR and one release, as 0083 and 0084 did.

## Assumptions

- The new requirement's "no telemetry" check covers only README text above `## Changelog`.
- 0.21.0 is a minor bump because a public command surface is removed, matching 0.19.0 for `/ptp:prd*`.
- The `/ptp:config` row "every key above" needs no edit.  It stays true once the rows are gone.
- `openspec/` is gitignored, so the `plugin-docs` spec changes only through this delta at archive time.
